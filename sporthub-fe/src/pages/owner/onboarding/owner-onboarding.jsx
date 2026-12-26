import { useState } from "react";
import { Building2, Home } from "lucide-react";
import { Link } from "react-router-dom";
import UserMenu from "../../../components/navigation/user-menu";
import { useAuth } from "../../../hooks/use-auth";
import { useOwnerField } from "../../../hooks/use-owner-field";
import { createFirstOwnerField } from "../../../services/owner-api";
import OwnerFieldForm from "../common/owner-field-form";

// ===== TRANG KHỞI TẠO SÂN ĐẦU TIÊN (GỘP GỌN 1 KHUNG DUY NHẤT) =====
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
      {/* ===== 1. TOPBAR TỐI GIẢN DÙNG CHUNG USERMENU ===== */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-dark-emerald text-white">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
          <Link to="/home" className="flex items-center gap-3">
            <span className="font-logo text-2xl leading-none tracking-wide bg-linear-to-r from-gold to-champagne text-transparent bg-clip-text">
              SPORTHUB
            </span>
            <span className="hidden border-l border-white/20 pl-3 font-body text-xs font-semibold uppercase tracking-[0.14em] text-soft-green sm:inline">
              Kênh Chủ Sân
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/home"
              aria-label="Về trang chủ"
              className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 font-body text-xs font-semibold text-white transition-colors hover:bg-white/15 sm:w-auto sm:px-3"
            >
              <Home className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Trang chủ</span>
            </Link>

            {user && (
              <UserMenu
                user={user}
                onLogout={logout}
                isLoggingOut={isLoggingOut}
                hideRoleLink
              />
            )}
          </div>
        </div>
      </header>

      {/* ===== 2. KHUNG DUY NHẤT: TIÊU ĐỀ NGẮN + FORM KHAI BÁO SÂN ===== */}
      <main className="mx-auto max-w-4xl px-4 py-4 sm:px-6">
        <section className="rounded-2xl border border-light-green bg-white shadow-[0_2px_12px_rgba(24,56,45,0.06)]">
          <div className="flex items-start gap-3.5 rounded-t-2xl border-b border-light-green bg-pale-green/55 px-5 py-3.5 sm:px-6">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald/12 text-emerald">
              <Building2 className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="font-heading text-xl font-bold uppercase tracking-wide text-forest sm:text-2xl">
                Khởi tạo sân bóng đầu tiên
              </h1>
              <p className="mt-0.5 font-body text-xs text-ink-muted sm:text-sm">
                Điền thông tin cơ bản của sân để chuyển thẳng vào mục Quản lý sân thiết lập sân con và bảng giá.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <OwnerFieldForm
              initialValues={{ phone: user?.phone || "" }}
              submitLabel="Tạo sân và tiếp tục"
              isSubmitting={isSubmitting}
              serverError={serverError}
              wardDropdownPlacement="top"
              onSubmit={handleCreateFirstField}
            />
          </div>
        </section>
      </main>
    </div>
  );
}