import { useState } from "react";
import { AlertCircle, CalendarX2, Loader2 } from "lucide-react";
import Button from "../ui/button";

// ===== 1. KHUNG TRẠNG THÁI DÙNG CHUNG (LOADING / LỖI / TRỐNG) =====
function ScheduleStatusCard({ borderClass = "border-light-green", fillHeight = false, children }) {
  return (
    <div
      className={`flex min-h-60 flex-col items-center justify-center gap-2.5 rounded-2xl border ${borderClass} bg-white p-8 text-center shadow-[0_2px_8px_rgba(24,56,45,0.04)] ${
        fillHeight ? "flex-1" : ""
      }`}
    >
      {children}
    </div>
  );
}

// ===== 2. KHUNG LƯỚI LỊCH DÙNG CHUNG (NGƯỜI CHƠI & CHỦ SÂN) =====
export default function ScheduleGridShell({
  scheduleGroups = [],
  activeType,
  isLoading = false,
  errorMessage = "",
  onRetry,
  onChangeType,
  loadingMessage = "Đang tải lịch sân...",
  emptyTitle = "Chưa có lịch hoạt động cho ngày này",
  emptyDescription = "Sân hiện chưa mở khung giờ hoạt động hoặc đang bảo trì.",
  emptyAction = null,
  legendItems = [],
  renderTabMeta,
  renderHeaderSummary,
  renderEmptyBody = null,
  colHeaderLabel = "Chọn sân",
  slotColMinWidthClass = "min-w-[104px]",
  selectedSubFieldId = null,
  selectedSlotId = null,
  renderSubFieldCell,
  renderCell,
  fillHeight = false,
}) {
  const [hoveredSlotId, setHoveredSlotId] = useState(null);

  if (isLoading && scheduleGroups.length === 0) {
    return (
      <ScheduleStatusCard fillHeight={fillHeight}>
        <Loader2 className="size-6 animate-spin text-emerald" aria-hidden="true" />
        <p className="font-body text-sm font-medium text-ink-muted">{loadingMessage}</p>
      </ScheduleStatusCard>
    );
  }

  if (errorMessage) {
    return (
      <ScheduleStatusCard borderClass="border-red-200" fillHeight={fillHeight}>
        <AlertCircle className="size-7 text-red-500" aria-hidden="true" />
        <p className="font-body text-sm font-semibold text-forest">{errorMessage}</p>
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Thử lại
          </Button>
        )}
      </ScheduleStatusCard>
    );
  }

  const activeGroup = scheduleGroups.find((item) => item.type === activeType) || scheduleGroups[0];

  if (!activeGroup) {
    return (
      <ScheduleStatusCard fillHeight={fillHeight}>
        <CalendarX2 className="size-7 text-ink-muted" aria-hidden="true" />
        <p className="font-body text-sm font-semibold text-forest">{emptyTitle}</p>
        <p className="max-w-md font-body text-xs text-ink-muted">{emptyDescription}</p>
        {emptyAction && <div className="mt-2">{emptyAction}</div>}
      </ScheduleStatusCard>
    );
  }

  const customEmptyBody = renderEmptyBody ? renderEmptyBody(activeGroup) : null;

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-light-green bg-white shadow-[0_2px_8px_rgba(24,56,45,0.04)] ${
        fillHeight ? "flex max-h-full min-h-0 flex-col" : ""
      }`}
    >
      {/* 2.1. Thanh Tab gạch chân chọn loại sân + thông tin tóm tắt bên phải */}
      <div className="flex shrink-0 flex-col gap-1 border-b border-light-green/70 px-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Chọn loại sân"
          className="-mb-px flex gap-4 sm:gap-6 overflow-x-auto overscroll-x-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {scheduleGroups.map((group) => {
            const isActive = group.type === activeGroup.type;
            return (
              <button
                key={group.type}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={(e) => {
                  onChangeType?.(group.type);
                  e.currentTarget.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                    inline: "center",
                  });
                }}
                className={`inline-flex shrink-0 items-baseline gap-2 border-b-2 py-2.5 transition-colors cursor-pointer ${
                  isActive
                    ? "border-emerald text-forest"
                    : "border-transparent text-ink-muted hover:text-forest"
                }`}
              >
                <span className="font-heading text-sm font-bold uppercase tracking-wide whitespace-nowrap">
                  {group.type}
                </span>
                {renderTabMeta && renderTabMeta(group, isActive)}
              </button>
            );
          })}
        </div>

        {renderHeaderSummary && (
          <div className="pb-2.5 lg:pb-0">{renderHeaderSummary(activeGroup)}</div>
        )}
      </div>

      {customEmptyBody ? (
        <div
          role="tabpanel"
          className={`flex min-h-[340px] items-center justify-center px-4 py-10 sm:px-6 transition-opacity duration-150 ${
            isLoading ? "opacity-60 pointer-events-none" : ""
          }`}
        >
          {customEmptyBody}
        </div>
      ) : (
        <>
          {/* 2.2. Hàng chú thích trạng thái (tự co gọn 2 hàng trên Mobile, không rớt lẻ Qua giờ) */}
          {legendItems.length > 0 && (
            <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-light-green/70 px-4 py-2.5 font-body text-xs font-semibold text-ink-muted sm:gap-x-5 sm:gap-y-1.5 sm:px-5">
              {legendItems.map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  {item.symbol ? (
                    <span className="w-3.5 shrink-0 text-center font-bold text-slate-400">
                      {item.symbol}
                    </span>
                  ) : (
                    <span className={`h-3.5 w-3.5 shrink-0 rounded border ${item.swatchClass}`} />
                  )}
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          )}

          {/* 2.3. Lưới Sân con × Khung giờ (khóa overscroll-x-none chống bung lệch cột sticky trên iOS) */}
          <div
            role="tabpanel"
            className={`overscroll-x-none transition-opacity duration-150 ${
              fillHeight
                ? "overflow-x-auto overflow-y-visible touch-pan-x lg:min-h-0 lg:flex-1 lg:overflow-auto lg:touch-auto [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-soft-green/70 hover:[&::-webkit-scrollbar-thumb]:bg-emerald/70"
                : "overflow-x-auto touch-pan-x"
            } ${isLoading ? "opacity-60 pointer-events-none" : ""}`}
          >
            <table
              className="w-full border-separate border-spacing-0"
              onMouseLeave={() => setHoveredSlotId(null)}
            >
              <thead>
                <tr>
                  <th
                    className={`sticky left-0 ${
                      fillHeight ? "z-10 lg:top-0 lg:z-30" : "z-10"
                    } w-22 min-w-[88px] sm:w-28 sm:min-w-[112px] border-r border-b border-light-green/70 bg-white px-2.5 py-3 sm:px-4 text-center font-heading text-xs sm:text-sm font-bold uppercase tracking-wider text-ink-muted`}
                  >
                    {colHeaderLabel}
                  </th>

                  {activeGroup.slots.map((slot) => {
                    const isColSelected = selectedSlotId === slot.id;
                    const colTone = isColSelected
                      ? "bg-pale-green text-emerald"
                      : hoveredSlotId === slot.id
                        ? "bg-page text-emerald"
                        : "bg-white text-forest";

                    return (
                      <th
                        key={slot.id}
                        className={`${
                          fillHeight ? "lg:sticky lg:top-0 lg:z-20" : ""
                        } ${slotColMinWidthClass} whitespace-nowrap border-b border-light-green/70 px-1.5 py-3 text-center font-heading text-sm font-bold tracking-wide tabular-nums transition-colors duration-150 ${colTone}`}
                      >
                        {slot.startTime} – {slot.endTime}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {activeGroup.subFields.map((subField) => {
                  const isRowSelected = selectedSubFieldId === subField.id;
                  const rowTone = isRowSelected
                    ? "bg-pale-green text-emerald"
                    : "bg-white text-forest group-hover/row:bg-page group-hover/row:text-emerald";

                  return (
                    <tr key={subField.id} className="group/row">
                      <td
                        onMouseEnter={() => setHoveredSlotId(null)}
                        className={`sticky left-0 z-10 whitespace-nowrap border-r border-b border-light-green/70 px-2.5 py-2 sm:px-4 text-center font-heading text-sm sm:text-base font-bold uppercase tracking-wide transition-colors duration-150 group-last/row:border-b-0 ${rowTone}`}
                      >
                        {renderSubFieldCell ? renderSubFieldCell(subField) : subField.name}
                      </td>

                      {activeGroup.slots.map((slot, slotIdx) => (
                        <td
                          key={slot.id}
                          onMouseEnter={() => setHoveredSlotId(slot.id)}
                          className="border-b border-light-green/50 p-1.5 group-last/row:border-b-0"
                        >
                          {renderCell(subField, slot, slotIdx, activeGroup)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}