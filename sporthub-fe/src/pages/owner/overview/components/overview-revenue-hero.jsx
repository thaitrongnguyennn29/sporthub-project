import { ArrowRight, Banknote, SlidersHorizontal, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../../../components/ui/button";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

const FIELD_STATUS_META = {
  ACTIVE: { label: "Đang hiển thị", dotClass: "bg-emerald-300" },
  PENDING_APPROVAL: { label: "Chờ duyệt", dotClass: "bg-amber-300" },
  HIDDEN: { label: "Đang ẩn", dotClass: "bg-red-300" },
};

// ===== TẦNG 1: HERO DOANH THU THÁNG & 2 THẺ HÀNH ĐỘNG NHANH =====
export default function OverviewRevenueHero({ overview, fieldName }) {
  const statusMeta = FIELD_STATUS_META[overview.fieldStatus] || FIELD_STATUS_META.PENDING_APPROVAL;
  const needsSetup =
    overview.activeSubFieldsCount === 0 || overview.activePricingRulesCount === 0;

  return (
    <section
      aria-label="Tổng quan doanh thu tháng này"
      className="relative shrink-0 overflow-hidden rounded-2xl bg-linear-to-br from-dark-emerald via-forest to-emerald px-5 py-4 text-white shadow-md sm:px-6 sm:py-5"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 right-10 size-56 rounded-full bg-gold/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full bg-soft-green/15 blur-3xl"
      />

      <div className="relative grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
        {/* Cột trái: Thực thu tháng này */}
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne/30 bg-gold/15 px-3 py-0.5 font-body text-xs font-semibold text-champagne">
              <Wallet className="size-3.5" aria-hidden="true" />
              <span>Thực thu tháng này</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-body text-xs font-medium text-white/90">
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${statusMeta.dotClass}`}
              />
              <span>{statusMeta.label}</span>
            </span>
          </div>

          <p className="mt-2 font-heading text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
            {formatCurrencyVnd(overview.monthCollectedRevenue)}
          </p>

          <p className="mt-1 flex flex-col gap-0.5 font-body text-xs text-white/80 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2 sm:text-sm">
            <span>
              Tổng giá trị{" "}
              <strong className="font-semibold text-champagne tabular-nums">
                {formatCurrencyVnd(overview.monthTotalBookingValue)}
              </strong>{" "}
              qua{" "}
              <strong className="font-semibold text-white tabular-nums">
                {overview.monthBookingsCount}
              </strong>{" "}
              đơn tại {fieldName || "cơ sở này"}
            </span>
            <span aria-hidden="true" className="hidden sm:inline-block size-1 rounded-full bg-white/40" />
            <span>
              Còn thu:{" "}
              <strong className="font-semibold text-amber-200 tabular-nums">
                {formatCurrencyVnd(overview.monthPendingCollectAmount)}
              </strong>
            </span>
          </p>

          <div className="mt-3">
            <Button variant="gold" size="xs" to="/owner/schedule" className="h-8 px-3.5">
              <span>Mở Lịch & Đơn đặt</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Cột phải: 2 thẻ báo việc cần chú ý */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          <Link
            to="/owner/schedule?view=bookings&status=NEED_PAYMENT"
            className="group flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md transition-all hover:border-champagne/50 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                  overview.unpaidBookingsCountAll > 0
                    ? "bg-amber-400/20 text-amber-200"
                    : "bg-emerald-400/20 text-emerald-200"
                }`}
              >
                <Banknote className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-body text-xs font-medium text-white/75">
                  Đơn cần thu tiền tại sân
                </p>
                <p className="mt-0.5 font-heading text-xl font-bold leading-tight text-white tabular-nums">
                  {overview.unpaidBookingsCountAll}
                  <span className="ml-1.5 font-body text-xs font-normal text-white/75">
                    {overview.unpaidBookingsCountAll > 0
                      ? "đơn chưa thu đủ"
                      : "đã thu đủ toàn bộ"}
                  </span>
                </p>
              </div>
            </div>
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 text-white/60 transition-transform group-hover:translate-x-1 group-hover:text-champagne"
            />
          </Link>

          <Link
            to="/owner/field"
            className="group flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md transition-all hover:border-champagne/50 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                  needsSetup
                    ? "bg-amber-400/20 text-amber-200"
                    : "bg-emerald-400/20 text-emerald-200"
                }`}
              >
                <SlidersHorizontal className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-body text-xs font-medium text-white/75">
                  Cấu hình sân & bảng giá
                </p>
                <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 font-heading text-xl font-bold leading-tight text-white tabular-nums">
                  <span>
                    {overview.activeSubFieldsCount}/{overview.totalSubFieldsCount}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-body text-xs font-normal text-white/75">
                    <span>sân mở</span>
                    <span aria-hidden="true" className="size-1 rounded-full bg-white/50" />
                    <span>{overview.activePricingRulesCount} khung giờ bật</span>
                  </span>
                </p>
              </div>
            </div>
            <ArrowRight
              aria-hidden="true"
              className="size-4 shrink-0 text-white/60 transition-transform group-hover:translate-x-1 group-hover:text-champagne"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}