import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, Calendar, Loader2, X } from "lucide-react";
import Button from "../../../../components/ui/button";
import CalendarPicker from "../../../../components/ui/calendar-picker";
import DashboardFilterBar from "../../../../components/ui/dashboard-filter-bar";
import { useClickOutside } from "../../../../hooks/use-click-outside";
import { getOwnerBookings } from "../../../../services/owner-api";
import { formatShortDate } from "../../../../utils/datetime-utils";
import BookingsTable from "./bookings-table";

const BOOKING_STATUS_TABS = [
  { value: "", label: "Tất cả" },
  { value: "NEED_PAYMENT", label: "Cần thu tiền" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "CLOSED", label: "Đã đóng" },
];
const VALID_STATUS_FILTERS = new Set(BOOKING_STATUS_TABS.map((item) => item.value));
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// ===== 1. NÚT LỌC 1 NGÀY VỚI POPOVER CALENDAR PICKER =====
function DateFilterButton({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  useClickOutside(containerRef, () => setIsOpen(false), isOpen);

  const handleSelect = (nextDate) => {
    setIsOpen(false);
    onChange?.(nextDate);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex h-10 w-full items-center justify-between gap-1.5 rounded-xl border px-3 font-body text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer sm:h-9 sm:w-auto sm:justify-start sm:text-xs ${
          value
            ? "border-emerald/45 bg-pale-green text-forest sm:pr-2"
            : "border-light-green bg-white text-ink-muted hover:border-soft-green hover:text-forest"
        }`}
      >
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
          <span className="tabular-nums">{value ? formatShortDate(value) : "Lọc ngày"}</span>
        </span>
        {value && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Xóa lọc ngày"
            onClick={(e) => {
              e.stopPropagation();
              onChange?.("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                onChange?.("");
              }
            }}
            className="ml-0.5 flex size-5 sm:size-4 items-center justify-center rounded-full text-emerald hover:bg-emerald/15 hover:text-forest"
          >
            <X className="size-3" aria-hidden="true" />
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute left-0 top-[calc(100%+8px)] z-40 w-72 rounded-xl border border-light-green bg-white p-3.5 shadow-2xl font-body sm:left-auto sm:right-0">
          <CalendarPicker value={value} onChange={handleSelect} allowPast />
        </div>
      )}
    </div>
  );
}

// ===== 2. TAB DANH SÁCH ĐƠN (TỰ QUẢN LÝ LỌC + GỌI API) =====
export default function BookingsTablePanel({
  fieldId,
  refreshTick = 0,
  onRefresh,
  onViewDetail,
  onRequestMarkPaid,
  onRequestCancel,
}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawStatus = (searchParams.get("status") || "").toUpperCase();
  const statusFilter = VALID_STATUS_FILTERS.has(rawStatus) ? rawStatus : "";
  const rawDate = searchParams.get("date") || "";
  const dateFilter = ISO_DATE_PATTERN.test(rawDate) ? rawDate : "";

  const updateFilterParams = (updates) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("view", "bookings");
    Object.entries(updates).forEach(([key, val]) => {
      if (val) {
        nextParams.set(key, val);
      } else {
        nextParams.delete(key);
      }
    });
    setSearchParams(nextParams, { replace: true });
  };

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [bookingsState, setBookingsState] = useState({
    fieldId: null,
    queryKey: "",
    items: [],
    error: "",
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryKey = `${fieldId}|${statusFilter}|${dateFilter}|${debouncedSearch}`;

  useEffect(() => {
    if (!fieldId) return;
    let isCancelled = false;

    getOwnerBookings(fieldId, {
      status: statusFilter,
      date: dateFilter,
      q: debouncedSearch,
    })
      .then((items) => {
        if (isCancelled) return;
        setBookingsState({
          fieldId,
          queryKey,
          items: Array.isArray(items) ? items : [],
          error: "",
        });
      })
      .catch((err) => {
        if (isCancelled) return;
        setBookingsState((prev) => ({
          fieldId,
          queryKey,
          items: prev.fieldId === fieldId ? prev.items : [],
          error: err.message || "Không thể tải danh sách đơn đặt sân.",
        }));
      });

    return () => {
      isCancelled = true;
    };
  }, [fieldId, statusFilter, dateFilter, debouncedSearch, queryKey, refreshTick]);

  const isSameField = bookingsState.fieldId === fieldId;
  const isLoading = !isSameField || bookingsState.queryKey !== queryKey;
  const bookings = isSameField ? bookingsState.items : [];
  const errorMessage = isLoading ? "" : bookingsState.error;
  const hasActiveFilter = Boolean(statusFilter || dateFilter || searchInput.trim());

  const handleResetFilters = () => {
    updateFilterParams({ status: "", date: "" });
    setSearchInput("");
    setDebouncedSearch("");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5">
      <div className="shrink-0">
        <DashboardFilterBar
          tabs={BOOKING_STATUS_TABS}
          activeTab={statusFilter}
          onTabChange={(nextStatus) => updateFilterParams({ status: nextStatus })}
          tabAriaLabel="Lọc đơn theo trạng thái"
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder="Tìm mã đơn, tên khách, SĐT, sân..."
          searchAriaLabel="Tìm kiếm đơn đặt sân"
          hasActiveFilter={hasActiveFilter}
          onReset={handleResetFilters}
          extraFilters={
            <DateFilterButton
              value={dateFilter}
              onChange={(nextDate) => updateFilterParams({ date: nextDate })}
            />
          }
        />
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {isLoading && bookings.length === 0 ? (
          <div className="flex min-h-60 flex-1 flex-col items-center justify-center gap-2.5 rounded-2xl border border-light-green bg-white p-8 text-center shadow-xs">
            <Loader2 className="size-6 animate-spin text-emerald" aria-hidden="true" />
            <p className="font-body text-sm font-medium text-ink-muted">
              Đang tải danh sách đơn đặt sân...
            </p>
          </div>
        ) : errorMessage ? (
          <div className="flex min-h-60 flex-1 flex-col items-center justify-center gap-2.5 rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
            <AlertCircle className="size-7 text-red-500" aria-hidden="true" />
            <p className="font-body text-sm font-semibold text-forest">{errorMessage}</p>
            {onRefresh && (
              <Button variant="secondary" size="sm" onClick={onRefresh}>
                Thử lại
              </Button>
            )}
          </div>
        ) : (
          <div
            className={`flex min-h-0 flex-1 flex-col transition-opacity duration-150 ${
              isLoading ? "opacity-60 pointer-events-none" : ""
            }`}
          >
            <BookingsTable
              bookings={bookings}
              hasActiveFilter={hasActiveFilter}
              onViewDetail={onViewDetail}
              onRequestMarkPaid={onRequestMarkPaid}
              onRequestCancel={onRequestCancel}
            />
          </div>
        )}
      </div>
    </div>
  );
}