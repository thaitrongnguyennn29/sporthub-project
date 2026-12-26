import { useCallback, useState } from "react";
import { AlertCircle, KeyRound, Loader2, X } from "lucide-react";
import AuthInput from "../../../components/auth/auth-input";
import Button from "../../../components/ui/button";
import Modal from "../../../components/ui/modal";
import { changeMyPassword } from "../../../services/user-api";
import { isStrongPassword, STRONG_PASSWORD_MESSAGE } from "../../../utils/text-utils";

const EMPTY_FORM = {
  currentPassword: "",
  newPassword: "",
  confirmNewPassword: "",
};

// ===== HỘP THOẠI ĐỔI MẬT KHẨU (DÙNG CHUNG VỎ MODAL) =====
export default function ChangePasswordModal({ isOpen, onClose, onSuccess }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleClose = useCallback(() => {
    if (!isSubmitting) {
      onClose();
    }
  }, [isSubmitting, onClose]);

  const handleAfterClose = () => {
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setErrorMessage("");
  };

  const handleChange = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (errorMessage) {
      setErrorMessage("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errors = {};
    if (!form.currentPassword) {
      errors.currentPassword = "Vui lòng nhập mật khẩu hiện tại.";
    }
    if (!isStrongPassword(form.newPassword)) {
      errors.newPassword = STRONG_PASSWORD_MESSAGE;
    } else if (form.newPassword === form.currentPassword) {
      errors.newPassword = "Mật khẩu mới phải khác mật khẩu hiện tại.";
    }
    if (!form.confirmNewPassword) {
      errors.confirmNewPassword = "Vui lòng xác nhận mật khẩu mới.";
    } else if (form.confirmNewPassword !== form.newPassword) {
      errors.confirmNewPassword = "Xác nhận mật khẩu mới không khớp.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const result = await changeMyPassword(form);
      setForm(EMPTY_FORM);
      onSuccess?.(result?.message || "Đổi mật khẩu thành công.");
      onClose();
    } catch (error) {
      setErrorMessage(error.message || "Không thể đổi mật khẩu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      labelledBy="change-password-title"
      maxWidth="max-w-md"
      panelClassName="rounded-3xl bg-pale-green shadow-[0_24px_60px_rgba(14,36,31,0.3)]"
      onAfterClose={handleAfterClose}
    >
      {/* 1. Header Modal đồng bộ màu emerald */}
      <div className="flex items-start justify-between gap-3 bg-emerald px-6 py-5 text-white">
        <div>
          <h2
            id="change-password-title"
            className="font-heading text-2xl font-bold uppercase tracking-wide text-white"
          >
            Đổi mật khẩu
          </h2>
          <p className="mt-1 font-body text-xs text-pale-green/90">
            Mật khẩu mới tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, chữ số và khác mật khẩu hiện tại.
          </p>
        </div>

        <button
          type="button"
          aria-label="Đóng cửa sổ"
          onClick={handleClose}
          className="flex size-9 sm:size-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-light-green transition-colors hover:bg-white/20 hover:text-champagne cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      {/* 2. Form đổi mật khẩu đồng bộ AuthInput */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
        <AuthInput
          id="current-password"
          name="currentPassword"
          type="password"
          label="Mật khẩu hiện tại"
          required={false}
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={(e) => handleChange("currentPassword", e.target.value)}
          error={fieldErrors.currentPassword}
        />

        <AuthInput
          id="new-password"
          name="newPassword"
          type="password"
          label="Mật khẩu mới"
          required={false}
          autoComplete="new-password"
          value={form.newPassword}
          onChange={(e) => handleChange("newPassword", e.target.value)}
          error={fieldErrors.newPassword}
        />

        <AuthInput
          id="confirm-new-password"
          name="confirmNewPassword"
          type="password"
          label="Xác nhận mật khẩu mới"
          required={false}
          autoComplete="new-password"
          value={form.confirmNewPassword}
          onChange={(e) => handleChange("confirmNewPassword", e.target.value)}
          error={fieldErrors.confirmNewPassword}
        />

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 font-body text-xs font-semibold text-red-700 sm:text-sm"
          >
            <AlertCircle className="size-4 shrink-0 text-red-500" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={handleClose} disabled={isSubmitting} className="shrink-0">
            Đóng
          </Button>
          <Button type="submit" disabled={isSubmitting} className="flex-1 sm:flex-none">
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Đang cập nhật...</span>
              </>
            ) : (
              <>
                <KeyRound className="size-4 text-champagne" />
                <span>Cập nhật mật khẩu</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}