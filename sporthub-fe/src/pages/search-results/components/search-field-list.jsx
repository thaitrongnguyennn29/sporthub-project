import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpDown, Check, ChevronDown } from "lucide-react";
import {
  FIELD_TYPE_OPTIONS,
  FIELDS_PER_PAGE,
  SORT_OPTIONS,
} from "../../../constants/field-options";
import { useClickOutside } from "../../../hooks/use-click-outside";
import Pagination from "../../../components/ui/pagination";
import { buildFieldPath } from "../../../utils/text-utils";
import { formatShortDate } from "../../../utils/datetime-utils";
import FieldCard, { FieldCardSkeleton } from "../../../components/field-card";

const FIELD_TYPE_LABELS = Object.fromEntries(
  FIELD_TYPE_OPTIONS.map((item) => [item.value, item.label])
);

export default function SearchFieldList({
  fields,
  isLoading,
  error,
  activeFilters = {},
  currentPage = 1,
  sortBy = "",
  onSortChange,
  onPageChange,
  onRemoveFilter,
}) {
  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef(null);
  const navigate = useNavigate();

  useClickOutside(sortRef, () => setIsSortOpen(false), isSortOpen);

  // Sắp xếp phía FE theo 2 tiêu chí thật (mặc định "" giữ nguyên thứ tự từ Backend)
  const sortedFields = useMemo(() => {
    if (sortBy === "reviews") {
      return [...fields].sort(
        (a, b) => (b.reviewsCount - a.reviewsCount) || (b.rating - a.rating)
      );
    }
    if (sortBy === "rating") {
      return [...fields].sort(
        (a, b) => (b.rating - a.rating) || (b.reviewsCount - a.reviewsCount)
      );
    }
    return fields;
  }, [fields, sortBy]);

  const totalPages = Math.max(1, Math.ceil(sortedFields.length / FIELDS_PER_PAGE));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * FIELDS_PER_PAGE;
  const paginatedFields = sortedFields.slice(startIndex, startIndex + FIELDS_PER_PAGE);

  const selectedSortOption = SORT_OPTIONS.find((item) => item.value === sortBy);

  const filterChips = [
    ...(activeFilters.fieldName
      ? [{ type: "q", value: activeFilters.fieldName, label: `Từ khóa: "${activeFilters.fieldName}"` }]
      : []),
    ...(activeFilters.playDate
      ? [{ type: "date", value: activeFilters.playDate, label: `Ngày: ${formatShortDate(activeFilters.playDate)}` }]
      : []),
    ...(activeFilters.startTime
      ? [{ type: "time", value: activeFilters.startTime, label: `Giờ chơi: ${activeFilters.startTime}` }]
      : []),
    ...(activeFilters.wards || []).map((ward) => ({
      type: "ward",
      value: ward,
      label: ward,
    })),
    ...(activeFilters.fieldTypes || []).map((type) => ({
      type: "type",
      value: type,
      label: FIELD_TYPE_LABELS[type] || type,
    })),
  ];

  return (
    <div className="lg:col-span-9 flex flex-col lg:min-h-[580px]">
      {/* Thanh tiêu đề kết quả & Chip tiêu chí lọc + Sắp xếp */}
      <div className="flex flex-col gap-2.5 rounded-2xl border border-light-green bg-page px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_2px_8px_rgba(24,56,45,0.04)]">
        <div className="flex items-center justify-between gap-2.5 sm:gap-4">
          <p className="min-w-0 font-body text-sm text-ink-muted">
            {isLoading ? (
              <span className="font-semibold text-emerald">
                Đang tải...
              </span>
            ) : error ? (
              <span className="text-ink-muted">
                Chưa tải được kết quả tìm kiếm
              </span>
            ) : (
              <>
                Tìm thấy{" "}
                <span className="font-semibold text-emerald">
                  {sortedFields.length} sân
                </span>{" "}
                phù hợp{filterChips.length > 0 ? ":" : ""}
              </>
            )}
          </p>

          <div ref={sortRef} className="relative shrink-0 whitespace-nowrap">
            <button
              type="button"
              aria-expanded={isSortOpen}
              onClick={() => setIsSortOpen((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 font-body text-xs transition-colors cursor-pointer sm:h-auto sm:gap-2 sm:px-3 sm:py-1.5 ${
                selectedSortOption
                  ? "font-semibold text-forest"
                  : "font-medium text-ink-muted"
              } ${
                isSortOpen
                  ? "border-emerald bg-white ring-2 ring-emerald/15"
                  : "border-light-green bg-white hover:border-emerald"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <ArrowUpDown size={14} className="text-emerald shrink-0" />
                <span>{selectedSortOption ? selectedSortOption.label : "Sắp xếp"}</span>
              </span>
              <ChevronDown
                size={14}
                className={`text-ink-muted transition-transform duration-150 ${
                  isSortOpen ? "rotate-180 text-emerald" : ""
                }`}
              />
            </button>

            {isSortOpen && (
              <div className="absolute right-0 top-[calc(100%+6px)] z-30 min-w-[170px] rounded-xl border border-light-green bg-white p-1.5 shadow-xl">
                {SORT_OPTIONS.map((option) => {
                  const isSelected = option.value === sortBy;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        onSortChange?.(isSelected ? "" : option.value);
                        setIsSortOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left font-body text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-emerald text-white font-semibold"
                          : "text-ink hover:bg-pale-green hover:text-forest font-medium"
                      }`}
                    >
                      <span>{option.label}</span>
                      {isSelected && <Check size={13} strokeWidth={2.5} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {filterChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {filterChips.map((chip) => (
              <button
                key={`${chip.type}-${chip.value}`}
                type="button"
                title="Bấm để bỏ lọc"
                onClick={() => onRemoveFilter && onRemoveFilter(chip.type, chip.value)}
                className="inline-flex items-center rounded-lg border border-light-green bg-pale-green px-2.5 py-1 font-body text-xs font-semibold text-forest hover:border-red-300 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Trạng thái đang tải  */}
      {isLoading && (
        <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-3.5 sm:gap-6 md:grid-cols-2">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <FieldCardSkeleton key={idx} />
          ))}
        </div>
      )}

      {/* Trạng thái lỗi */}
      {!isLoading && error && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-6 text-center font-body text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Trạng thái không có sân phù hợp */}
      {!isLoading && !error && sortedFields.length === 0 && (
        <div className="mt-6 rounded-2xl border border-light-green bg-white p-8 text-center font-body text-sm text-ink-muted">
          Không tìm thấy sân nào phù hợp với điều kiện hiện tại. Bạn thử xóa bớt bộ lọc hoặc tìm từ khóa khác nhé.
        </div>
      )}

      {/* Lưới hiển thị các thẻ sân bóng + phân trang mềm mại */}
      {!isLoading && !error && sortedFields.length > 0 && (
        <>
          <div className="mt-4 sm:mt-6 grid grid-cols-1 gap-3.5 sm:gap-6 md:grid-cols-2">
            {paginatedFields.map((field) => (
              <FieldCard
                key={field.id}
                field={field}
                onBooking={(selectedField) => {
                  const params = new URLSearchParams();
                  if (activeFilters.playDate) {
                    params.set("date", activeFilters.playDate);
                  }
                  const matchedType = activeFilters.fieldTypes?.find((type) =>
                    selectedField.fieldTypes?.includes(type)
                  );
                  if (matchedType) {
                    params.set("type", matchedType);
                  }
                  const query = params.toString() ? `?${params.toString()}` : "";
                  navigate(`${buildFieldPath(selectedField)}${query}`, {
                    state: { field: selectedField },
                  });
                }}
              />
            ))}
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={onPageChange}
            ariaLabel="Phân trang danh sách sân"
          />
        </>
      )}
    </div>
  );
}