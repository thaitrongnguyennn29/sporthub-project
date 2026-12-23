import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ReceiptText,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

// ===== 1. DANH SÁCH LỐI TẮT NGHIỆP VỤ QUẢN TRỊ =====
const QUICK_ACTIONS = [
  {
    to: "/admin/users",
    title: "Quản lý & duyệt tài khoản",
    description: "Phê duyệt chủ sân đăng ký mới, khóa hoặc mở khóa tài khoản vi phạm.",
    icon: Users,
    iconClass: "bg-forest text-champagne",
  },
  {
    to: "/admin/fields",
    title: "Kiểm soát cụm sân công khai",
    description: "Duyệt cụm sân mới, ẩn / mở lại hiển thị và tự động làm mới cache Redis.",
    icon: Building2,
    iconClass: "bg-emerald text-white",
  },
  {
    to: "/admin/transactions",
    title: "Đối soát chuyển khoản VietQR",
    description: "Tra cứu mã giao dịch ngân hàng, lọc đơn chuyển thiếu, chuyển dư hoặc sai mã.",
    icon: ReceiptText,
    iconClass: "bg-gold/20 text-forest",
  },
];

// ===== 2. KHỐI LỐI TẮT QUẢN TRỊ & SỨC KHỎE HỆ THỐNG =====
export default function OverviewHealthSection({
  overview,
  activeFieldPercent,
  playerPercent,
  totalAccounts,
}) {
  const pendingFieldsCount = overview.pendingFieldsCount || 0;
  const pendingTasksTotal =
    overview.pendingOwnersCount + pendingFieldsCount + overview.abnormalTransactionsCount;

  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Cột trái: 3 lối tắt nghiệp vụ */}
      <div className="rounded-2xl border border-light-green/90 bg-white p-5 shadow-xs lg:col-span-7">
        <h2 className="font-heading text-xl font-bold uppercase tracking-wide text-forest">
          Tác vụ quản trị trọng tâm
        </h2>
        <p className="mt-0.5 font-body text-xs text-ink-muted">
          Đi nhanh vào các màn hình kiểm duyệt và vận hành hằng ngày.
        </p>

        <div className="mt-3.5 space-y-2.5">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className="group flex items-center justify-between gap-4 rounded-2xl border border-light-green/80 bg-page/60 p-3 transition-all duration-200 hover:border-emerald/40 hover:bg-pale-green/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${action.iconClass}`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-body text-sm font-bold text-forest">{action.title}</p>
                    <p className="mt-0.5 truncate font-body text-xs text-ink-muted">
                      {action.description}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-emerald/60 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-emerald"
                />
              </Link>
            );
          })}
        </div>
      </div>

      {/* Cột phải: Tỷ lệ trực quan sức khỏe vận hành */}
      <div className="flex flex-col justify-between rounded-2xl border border-light-green/90 bg-white p-5 shadow-xs lg:col-span-5">
        <div>
          <h2 className="font-heading text-xl font-bold uppercase tracking-wide text-forest">
            Sức khỏe hệ thống
          </h2>
          <p className="mt-0.5 font-body text-xs text-ink-muted">
            Tổng hợp trực tiếp từ dữ liệu PostgreSQL hiện tại.
          </p>

          <div className="mt-4 space-y-4">
            {/* Thanh 1: Tỷ lệ cụm sân hoạt động */}
            <div>
              <div className="flex items-center justify-between font-body text-xs">
                <span className="font-semibold text-ink">Cụm sân hiển thị công khai</span>
                <span className="font-bold text-forest tabular-nums">
                  {activeFieldPercent}% ({overview.activeFieldsCount}/{overview.totalFieldsCount})
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-pale-green">
                <div
                  className="h-full rounded-full bg-linear-to-r from-emerald to-soft-green transition-all duration-500"
                  style={{ width: `${activeFieldPercent}%` }}
                />
              </div>
            </div>

            {/* Thanh 2: Cơ cấu tài khoản Người chơi / Chủ sân */}
            <div>
              <div className="flex items-center justify-between font-body text-xs">
                <span className="font-semibold text-ink">Cơ cấu Người chơi / Chủ sân</span>
                <span className="font-bold text-forest tabular-nums">
                  {overview.totalPlayers} / {overview.totalOwners}
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-amber-100">
                <div
                  className="h-full rounded-full bg-forest transition-all duration-500"
                  style={{ width: `${playerPercent}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between font-body text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-forest" aria-hidden="true" />
                  Người chơi ({playerPercent}%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-amber-400" aria-hidden="true" />
                  Chủ sân ({totalAccounts > 0 ? 100 - playerPercent : 0}%)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Hộp kết luận hàng đợi xử lý */}
        <div
          className={`mt-4 flex items-start gap-3 rounded-2xl border p-3.5 ${
            pendingTasksTotal > 0
              ? "border-amber-200 bg-amber-50/70 text-amber-900"
              : "border-emerald-200 bg-emerald-50/70 text-emerald-900"
          }`}
        >
          {pendingTasksTotal > 0 ? (
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden="true" />
          )}
          <div className="font-body text-xs leading-relaxed">
            {pendingTasksTotal > 0 ? (
              <>
                <p className="font-bold">
                  Đang có {pendingTasksTotal} mục cần quản trị viên rà soát
                </p>
                <p className="mt-0.5 opacity-85">
                  Gồm {overview.pendingOwnersCount} chủ sân chờ duyệt, {pendingFieldsCount} cụm sân chờ duyệt và{" "}
                  {overview.abnormalTransactionsCount} giao dịch QR bất thường.
                </p>
              </>
            ) : (
              <>
                <p className="font-bold">Hệ thống đang vận hành ổn định</p>
                <p className="mt-0.5 opacity-85">
                  Không có hồ sơ chủ sân tồn đọng hay giao dịch VietQR lệch cần đối soát.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}