import { useCallback, useState } from "react";
import RequireAuthGate from "../../components/auth/require-auth-gate";
import Toast from "../../components/ui/toast";
import { useAuth } from "../../hooks/use-auth";
import ProfileInfoCard from "./components/profile-info-card";
import ChangePasswordModal from "./components/change-password-modal";

// ===== 1. TRANG HỒ SƠ CÁ NHÂN (/profile) =====
export default function ProfilePage() {
  return (
    <RequireAuthGate>
      <ProfileContent />
    </RequireAuthGate>
  );
}

// ===== 2. CARD THÔNG TIN TÀI KHOẢN =====
function ProfileContent() {
  const { user, updateUser } = useAuth();
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const handleClosePasswordModal = useCallback(() => {
    setIsPasswordModalOpen(false);
  }, []);

  const handleCloseToast = useCallback(() => {
    setToastMessage("");
  }, []);

  return (
    <div className="min-h-screen bg-pale-green pb-16">
      <section className="bg-linear-to-br from-forest to-emerald pt-24 pb-7 shadow-[0_8px_24px_rgba(14,36,31,0.14)] sm:pb-8">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <h1 className="font-heading text-2xl font-bold uppercase tracking-wide text-white sm:text-4xl">
            Thông tin <span className="text-champagne">tài khoản</span>
          </h1>
          <p className="mt-1 font-body text-xs text-light-green sm:text-sm">
            Quản lý thông tin liên hệ cá nhân và bảo mật mật khẩu.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-2xl px-4 pt-6 sm:px-6 sm:pt-8">
        <ProfileInfoCard
          key={user.id}
          user={user}
          onUpdated={updateUser}
          onOpenChangePassword={() => setIsPasswordModalOpen(true)}
          onSuccess={setToastMessage}
        />
      </section>

      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={handleClosePasswordModal}
        onSuccess={setToastMessage}
      />

      <Toast message={toastMessage} onClose={handleCloseToast} />
    </div>
  );
}