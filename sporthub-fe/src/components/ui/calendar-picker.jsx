import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TODAY_DATE, buildMonthCalendar } from "../../utils/datetime-utils";

export default function CalendarPicker({
  value,
  onChange,
  allowPast = false,
  maxDate = null,
  maxDateNote = "",
}) {
  const [todayYear, todayMonth] = TODAY_DATE.split("-").map(Number);
  const [maxYear, maxMonth] = maxDate ? maxDate.split("-").map(Number) : [null, null];

  const [view, setView] = useState(() => {
    const [year, month] = (value || TODAY_DATE).split("-").map(Number);
    return { year, month };
  });

  const calendarCells = useMemo(
    () => buildMonthCalendar(view.year, view.month),
    [view.year, view.month]
  );

  const viewMonthIndex = view.year * 12 + view.month;
  const minMonthIndex = todayYear * 12 + todayMonth;
  const maxMonthIndex = maxYear ? maxYear * 12 + maxMonth : null;

  const canGoPrevMonth = allowPast || viewMonthIndex > minMonthIndex;
  const canGoNextMonth = maxMonthIndex === null || viewMonthIndex < maxMonthIndex;

  const handleShiftMonth = (delta) => {
    if (delta < 0 && !canGoPrevMonth) return;
    if (delta > 0 && !canGoNextMonth) return;

    setView((current) => {
      let nextMonth = current.month + delta;
      let nextYear = current.year;
      if (nextMonth < 1) {
        nextMonth = 12;
        nextYear -= 1;
      } else if (nextMonth > 12) {
        nextMonth = 1;
        nextYear += 1;
      }
      return { year: nextYear, month: nextMonth };
    });
  };

  return (
    <div>
      {/* 1. Header tháng/năm */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          aria-label="Tháng trước"
          disabled={!canGoPrevMonth}
          onClick={() => handleShiftMonth(-1)}
          className="flex size-9 sm:size-7 items-center justify-center rounded-lg text-forest transition-colors hover:bg-pale-green cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
        >
          <ChevronLeft size={16} />
        </button>

        <span className="font-heading text-base font-semibold tracking-wide text-forest">
          Tháng {view.month}, {view.year}
        </span>

        <button
          type="button"
          aria-label="Tháng sau"
          disabled={!canGoNextMonth}
          onClick={() => handleShiftMonth(1)}
          className="flex size-9 sm:size-7 items-center justify-center rounded-lg text-forest transition-colors hover:bg-pale-green cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* 2. Hàng thứ */}
      <div className="mb-1 grid grid-cols-7 text-center font-heading text-xs font-semibold text-emerald">
        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((weekday) => (
          <div key={weekday} className="py-1">
            {weekday}
          </div>
        ))}
      </div>

      {/* 3. Lưới các ngày */}
      <div className="grid grid-cols-7 gap-1">
        {calendarCells.map((cell) => {
          const isToday = cell.dateString === TODAY_DATE;
          const isSelected = cell.dateString === value;
          const isPast = !allowPast && cell.dateString < TODAY_DATE;
          const isBeyondMax = Boolean(maxDate) && cell.dateString > maxDate;
          const isDisabled = isPast || isBeyondMax;

          return (
            <button
              key={cell.dateString}
              type="button"
              disabled={isDisabled}
              onClick={() => !isDisabled && onChange?.(cell.dateString)}
              className={`flex h-9 items-center justify-center rounded-lg text-xs font-medium transition-all ${
                isDisabled
                  ? "cursor-not-allowed opacity-30 text-ink-muted"
                  : "cursor-pointer"
              } ${
                isSelected
                  ? "bg-emerald text-white font-bold shadow-xs"
                  : isToday
                    ? "border border-emerald text-emerald font-bold hover:bg-pale-green"
                    : cell.isCurrentMonth
                      ? "text-ink hover:bg-pale-green hover:text-forest"
                      : "text-ink-muted/50 hover:bg-pale-green/50"
              }`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      {/* 4. Ghi chú giới hạn (nếu có) & nút chọn nhanh Hôm nay */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-light-green/60 pt-2">
        {maxDateNote ? (
          <span className="font-body text-[11px] font-medium text-ink-muted">
            {maxDateNote}
          </span>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => {
            setView({ year: todayYear, month: todayMonth });
            onChange?.(TODAY_DATE);
          }}
          className="rounded-lg px-2 py-1.5 sm:px-0 sm:py-0 font-heading text-xs font-semibold uppercase tracking-wider text-emerald transition-colors hover:text-forest cursor-pointer"
        >
          Hôm nay
        </button>
      </div>
    </div>
  );
}
