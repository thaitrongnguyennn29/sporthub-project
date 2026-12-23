import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Home,
  Loader2,
  LogOut,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../../hooks/use-auth";
import { useOwnerField } from "../../../hooks/use-owner-field";
import { createFirstOwnerField } from "../../../services/owner-api";
import OwnerFieldForm from "../common/owner-field-form";

const ONBOARDING_STEPS = [
  {
    icon: Building2,
    title: "1. Khai báo sân",
    desc: "Điền tên sân, địa chỉ, hotline và tải ảnh bìa.",
    active: true,
  },
  {
    icon: SlidersHorizontal,
    title: "2. Sân con & Bảng giá",
    desc: "Thêm sân con (5/7/11) và bộ 11 ca chuẩn 90 phút.",
    active: false,
  },
  {
    icon: CheckCircle2,
    title: "3. Duyệt hiển thị",
    desc: "Quản trị viên duyệt để sân mở đặt công khai.",
    active: false,
  },
];

// ===== TRANG KHỞI TẠO SÂN ĐẦU TIÊN (ĐỘC LẬP, KHÔNG DÙNG SIDEBAR DASHBOARD) =====
export default function OwnerOnboardingPage() {
  const { user, logout, isLoggingOut } = useAuth();
  const { reloadFields } = useOwnerField();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const handleCreateFirstField = async (payload) => {
    setIsSubmitting(true);
    setServerError("");
    try {
      const created = await createFirstOwnerField(payload);
      const createdId = created?.field?.id || null;
      // Sau khi tải lại có 1 sân (0 sân con), OwnerGate tự chuyển thẳng sang /owner/field
      await reloadFields(createdId);
    } catch (err) {
      setServerError(err.message || "Không thể tạo sân mới, vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-page">
      {/* ===== 1. TOPBAR TỐI GIẢN CHO LUỒNG KHỞI TẠO ===== */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-dark-emerald text-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/home" className="flex items-center gap-3">
            <span className="font-logo text-2xl leading-none tracking-wide bg-linear-to-r from-gold to-champagne text-transparent bg-clip-text">
              SPORTHUB
            </span>
            <span className="hidden border-l border-white/20 pl-3 font-body text-xs font-semibold uppercase tracking-[0.14em] text-soft-green sm:inline">
              Khởi tạo sân bóng
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {user?.fullName && (
              <span className="hidden font-body text-xs font-semibold text-soft-green md:inline">
                {user.fullName}
              </span>
            )}

            <Link
              to="/home"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 font-body text-xs font-semibold text-white transition-colors hover:bg-white/15"
            >
              <Home className="size-3.5" aria-hidden="true" />
              <span>Trang chủ</span>
            </Link>

            <button
              type="button"
              disabled={isLoggingOut}
              onClick={logout}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-400/35 bg-red-500/15 px-3 font-body text-xs font-semibold text-red-100 transition-colors hover:bg-red-500/25 disabled:opacity-60 cursor-pointer"
            >
              {isLoggingOut ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="size-3.5" aria-hidden="true" />
              )}
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      {/* ===== 2. NỘI DUNG KHỞI TẠO 3 BƯỚC + FORM KHAI BÁO SÂN ===== */}
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-emerald/20 bg-linear-to-r from-dark-emerald to-forest p-6 text-white shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full border border-champagne/30 bg-white/10 px-3 py-1 font-body text-xs font-semibold text-champagne">
            <Sparkles className="size-3.5" aria-hidden="true" />
            <span>Bước 1 / 3 — Khởi tạo sân đầu tiên</span>
          </div>
          <h1 className="mt-3 font-heading text-2xl font-bold tracking-wide sm:text-3xl">
            Chào mừng bạn đến với Kênh Chủ Sân
          </h1>
          <p className="mt-1.5 max-w-2xl font-body text-sm text-soft-green">
            Hoàn tất thông tin sân bóng bên dưới để chuyển sang thiết lập sân
            con, bảng giá và mở đặt lịch trên SPORTHUB.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {ONBOARDING_STEPS.map((step) => {
              const StepIcon = step.icon;
              return (
                <div
                  key={step.title}
                  className={`rounded-xl border p-3.5 ${
                    step.active
                      ? "border-champagne/50 bg-white/12"
                      : "border-white/10 bg-white/5 opacity-80"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <StepIcon
                      className="size-4 shrink-0 text-champagne"
                      aria-hidden="true"
                    />
                    <span className="font-heading text-sm font-bold text-white">
                      {step.title}
                    </span>
                  </div>
                  <p className="mt-1 font-body text-xs text-soft-green">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-light-green bg-white p-6 shadow-xs sm:p-7">
          <OwnerFieldForm
            submitLabel="Tạo sân và sang bước cấu hình"
            isSubmitting={isSubmitting}
            serverError={serverError}
            onSubmit={handleCreateFirstField}
          />
        </div>
      </main>
    </div>
  );
}
