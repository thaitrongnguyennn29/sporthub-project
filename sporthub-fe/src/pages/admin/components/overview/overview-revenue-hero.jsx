import { AlertTriangle, ArrowRight, UserCheck, Wallet, Building2 } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../../../components/ui/button";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

// ===== HERO BANNER DOANH THU VIETQR & 2 MỤC CẦN ADMIN XỬ LÝ NGAY =====
export default function OverviewRevenueHero({ overview }) {
  const alertCards = [
    {
      to: "/admin/users?status=PENDING_APPROVAL",
      label: "Chủ sân chờ phê duyệt",
      count: overview.pendingOwnersCount,
      note: overview.pendingOwnersCount > 0 ? "hồ sơ cần duyệt" : "đã xử lý hết",
      icon: UserCheck,
      iconBg:
        overview.pendingOwnersCount > 0
          ? "bg-amber-400/20 text-amber-200"
          : "bg-emerald-400/20 text-emerald-200",
    },
    {
      to: "/admin/fields?status=PENDING_APPROVAL",
      label: "Cụm sân chờ phê duyệt",
      count: overview.pendingFieldsCount || 0,
      note: (overview.pendingFieldsCount || 0) > 0 ? "cụm sân cần duyệt" : "đã xử lý hết",
      icon: Building2,
      iconBg:
        (overview.pendingFieldsCount || 0) > 0
          ? "bg-amber-400/20 text-amber-200"
          : "bg-emerald-400/20 text-emerald-200",
    },
    {
      to: "/admin/transactions?status=ABNORMAL",
      label: "Giao dịch QR bất thường",
      count: overview.abnormalTransactionsCount,
      note: overview.abnormalTransactionsCount > 0 ? "cần kiểm tra ngay" : "mọi giao dịch khớp",
      icon: AlertTriangle,
      iconBg:
        overview.abnormalTransactionsCount > 0
          ? "bg-red-400/20 text-red-200"
          : "bg-emerald-400/20 text-emerald-200",
    },
  ];

  return (
    <section className="relative overflow-hidden rounded-3xl bg-linear-to-br from-dark-emerald via-forest to-emerald p-5 text-white shadow-lg sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 right-10 size-64 rounded-full bg-gold/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-soft-green/15 blur-3xl"
      />

      <div className="relative grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
        {/* Cột trái: Tổng doanh thu VietQR đã đối soát */}
        <div className="lg:col-span-7">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne/30 bg-gold/15 px-3 py-1 font-body text-xs font-semibold text-champagne">
            <Wallet className="size-3.5" aria-hidden="true" />
            <span>Dòng tiền VietQR đã đối soát</span>
          </span>

          <p className="mt-3 font-heading text-4xl font-bold tracking-tight text-white tabular-nums sm:text-5xl">
            {formatCurrencyVnd(overview.totalQrRevenue)}
          </p>

          <p className="mt-1.5 max-w-xl font-body text-sm text-white/80">
            Tổng số tiền đã ghi nhận thành công qua Webhook ngân hàng, tương ứng{" "}
            <span className="font-semibold text-champagne tabular-nums">
              {overview.confirmedBookingsCount}
            </span>{" "}
            đơn đặt sân đã chốt lịch trên SPORTHUB.
          </p>

          <div className="mt-4">
            <Button variant="gold" size="sm" to="/admin/transactions">
              <span>Mở sổ đối soát QR</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Cột phải: 3 thẻ báo việc cần Admin xử lý */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {alertCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="group flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-white/10 p-2.5 backdrop-blur-md transition-all duration-200 hover:border-champagne/50 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div
                    className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-body text-xs font-medium text-white/75">{card.label}</p>
                    <p className="mt-0.5 font-heading text-xl font-bold text-white tabular-nums">
                      {card.count}
                      <span className="ml-1.5 font-body text-xs font-normal text-white/75">
                        {card.note}
                      </span>
                    </p>
                  </div>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-white/60 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-champagne"
                />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}