import { useState } from "react";
import { BarChart3 } from "lucide-react";
import { TODAY_DATE, formatWeekdayAndDate } from "../../../../utils/datetime-utils";
import { formatCurrencyVnd, formatShortPrice } from "../../../../utils/format-utils";

function formatShortDay(dateString) {
  if (!dateString) return "";
  const [, month, day] = dateString.split("-");
  return `${day}/${month}`;
}

function formatCompactMoney(amount) {
  const num = Number(amount || 0);
  if (num <= 0) return "";
  if (num >= 1_000_000) {
    const millions = num / 1_000_000;
    return `${Number.isInteger(millions) ? millions : millions.toFixed(1)}tr`;
  }
  return formatShortPrice(num);
}

// ===== TẦNG 3 (TRÁI): BIỂU ĐỒ CỘT DOANH THU 7 NGÀY GẦN NHẤT =====
export default function RevenueChartCard({ points = [] }) {
  const [selectedDate, setSelectedDate] = useState("");

  // Mặc định chọn ngày gần nhất có phát sinh doanh thu (nếu 7 ngày đều 0 thì chọn Hôm nay)
  const activePoint =
    points.find((item) => item.date === selectedDate) ||
    [...points]
      .reverse()
      .find((item) => Number(item.totalValue || 0) > 0 || Number(item.bookingsCount || 0) > 0) ||
    points[points.length - 1] ||
    null;

  const maxChartValue = points.reduce(
    (max, p) => Math.max(max, Number(p.totalValue || 0), Number(p.collectedRevenue || 0)),
    0
  );
  const totalCollected7Days = points.reduce((sum, p) => sum + Number(p.collectedRevenue || 0), 0);

  return (
    <div className="flex min-h-0 flex-col rounded-2xl border border-light-green/90 bg-white shadow-xs lg:col-span-6">
      {/* Đầu thẻ + chú thích 2 lớp màu */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-light-green/60 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-pale-green text-emerald">
            <BarChart3 className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-base font-bold uppercase tracking-wide text-forest leading-tight">
              Doanh thu 7 ngày gần nhất
            </h2>
            <p className="mt-0.5 font-body text-xs text-ink-muted tabular-nums">
              Thực thu 7 ngày:{" "}
              <strong className="font-semibold text-forest">
                {formatCurrencyVnd(totalCollected7Days)}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 font-body text-[11px] font-medium text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-xs bg-soft-green" />
            <span>Đã thực thu</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-xs border border-light-green bg-pale-green" />
            <span>Tổng giá trị</span>
          </span>
        </div>
      </div>

      {/* Thân biểu đồ 7 cột */}
      <div className="flex min-h-0 flex-1 flex-col p-4">
        <div className="relative flex min-h-[130px] flex-1 items-end gap-1.5 sm:gap-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-6 bottom-8 flex flex-col justify-between"
          >
            <div className="border-t border-dashed border-light-green/65" />
            <div className="border-t border-dashed border-light-green/65" />
            <div className="border-t border-light-green/80" />
          </div>

          {points.map((point) => {
            const isSelected = activePoint?.date === point.date;
            const isToday = point.date === TODAY_DATE;
            const totalVal = Number(point.totalValue || 0);
            const collectedVal = Number(point.collectedRevenue || 0);
            const totalHeightPct =
              maxChartValue > 0
                ? Math.max(totalVal > 0 ? 14 : 0, Math.round((totalVal / maxChartValue) * 100))
                : 0;
            const collectedRatioPct =
              totalVal > 0 ? Math.min(100, Math.round((collectedVal / totalVal) * 100)) : 0;

            const dateLabelClass = isSelected
              ? "bg-forest font-semibold text-white"
              : isToday
                ? "font-semibold text-emerald group-hover:bg-pale-green"
                : "font-medium text-ink-muted group-hover:bg-pale-green/70 group-hover:text-forest";

            return (
              <button
                key={point.date}
                type="button"
                onClick={() => setSelectedDate(point.date)}
                aria-pressed={isSelected}
                className="group relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5 px-0.5 sm:px-1 py-1.5 cursor-pointer"
              >
                <span className="h-4 font-body text-[11px] font-semibold text-ink-muted tabular-nums group-hover:text-forest">
                  {formatCompactMoney(totalVal)}
                </span>

                <div className="flex w-full max-w-11 flex-1 items-end justify-center">
                  {totalHeightPct > 0 ? (
                    <div
                      className="flex w-full items-end overflow-hidden rounded-t-xl border border-b-0 border-light-green/90 bg-pale-green transition-all duration-300"
                      style={{ height: `${totalHeightPct}%` }}
                    >
                      <div
                        className={`w-full rounded-t-lg transition-all duration-300 ${
                          isSelected
                            ? "bg-linear-to-t from-emerald/85 to-soft-green"
                            : "bg-linear-to-t from-muted-emerald/70 to-soft-green/85 group-hover:from-emerald/75"
                        }`}
                        style={{ height: `${collectedRatioPct}%` }}
                      />
                    </div>
                  ) : (
                    <div className="h-1 w-8 rounded-full bg-light-green/70" />
                  )}
                </div>

                <span className={`rounded-md px-1 sm:px-2 py-0.5 font-body text-[10px] sm:text-[11px] whitespace-nowrap tabular-nums transition-colors ${dateLabelClass}`}>
                  {isToday ? (
                    <>
                      <span className="sm:hidden">{formatShortDay(point.date)}</span>
                      <span className="hidden sm:inline">Hôm nay</span>
                    </>
                  ) : (
                    formatShortDay(point.date)
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Thanh chi tiết ngày đang chọn */}
        {activePoint && (
          <div className="mt-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-light-green/70 bg-page/65 px-3.5 py-2 font-body text-xs">
            <div className="flex items-center gap-2 font-semibold text-forest">
              <span>{formatWeekdayAndDate(activePoint.date)}</span>
              <span aria-hidden="true" className="size-1 rounded-full bg-emerald/40" />
              <span className="tabular-nums text-ink-muted">{activePoint.bookingsCount} đơn</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 tabular-nums">
              <span className="text-ink-muted">
                Đã thu:{" "}
                <strong className="font-bold text-emerald">
                  {formatCurrencyVnd(activePoint.collectedRevenue)}
                </strong>
              </span>
              <span className="text-ink-muted">
                Tổng đơn:{" "}
                <strong className="font-bold text-forest">
                  {formatCurrencyVnd(activePoint.totalValue)}
                </strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}