import { useState } from "react";
import { AlertCircle, KeyRound, Loader2, Mail, Phone, Save, User } from "lucide-react";
import Button from "../../../components/ui/button";
import FormInput from "../../../components/ui/form-input";
import InfoRow from "../../../components/ui/info-row";
import { updateMyProfile } from "../../../services/user-api";
import { isValidEmail } from "../../../utils/text-utils";

const VN_PHONE_REGEX = /^0[35789]\d{8}$/;

function getRoleLabel(role) {
  if (role === "FIELD_OWNER") return "Chủ sân bóng";
  if (role === "ADMIN") return "Quản trị viên";
  return "Người chơi";
}

function validateProfile(values) {
  const errors = {};
  const trimmedName = values.fullName.trim();
  const trimmedPhone = values.phone.trim();
  const trimmedEmail = values.email.trim();

  if (trimmedName.length < 2) {
    errors.fullName = "Họ và tên phải có ít nhất 2 ký tự.";
  }
  if (!trimmedPhone) {
    errors.phone = "Số điện thoại không được để trống.";
  } else if (!VN_PHONE_REGEX.test(trimmedPhone)) {
    errors.phone = "Số điện thoại phải gồm 10 chữ số (bắt đầu bằng 03, 05, 07, 08 hoặc 09).";
  }
  if (trimmedEmail && !isValidEmail(trimmedEmail)) {
    errors.email = "Email chưa đúng định dạng.";
  }
  return errors;
}

// ===== THÔNG TIN TÀI KHOẢN & CẬP NHẬT HỒ SƠ =====
export default function ProfileInfoCard({ user, onUpdated, onOpenChangePassword, onSuccess }) {
  const [form, setForm] = useState({
    fullName: user.fullName || "",
    phone: user.phone || "",
    email: user.email || "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const hasChanges =
    form.fullName.trim() !== (user.fullName || "") ||
    form.phone.trim() !== (user.phone || "") ||
    form.email.trim().toLowerCase() !== (user.email || "").toLowerCase();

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
    if (isSaving) return;

    const errors = validateProfile(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      const updatedUser = await updateMyProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
      });
      onUpdated(updatedUser);
      setForm({
        fullName: updatedUser.fullName || "",
        phone: updatedUser.phone || "",
        email: updatedUser.email || "",
      });
      onSuccess?.("Cập nhật thông tin tài khoản thành công.");
    } catch (error) {
      setErrorMessage(error.message || "Không thể cập nhật thông tin tài khoản.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-light-green bg-white shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-green/70 bg-pale-green/50 px-5 py-4 sm:px-6">
        <div>
          <h2 className="font-heading text-xl font-bold uppercase tracking-wide text-forest">
            Thông tin cá nhân
          </h2>
          <p className="mt-0.5 font-body text-xs text-ink-muted">
            Cập nhật họ tên, số điện thoại và email liên hệ của bạn.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={onOpenChangePassword} className="w-full sm:w-auto">
          <KeyRound className="size-4 text-emerald" />
          <span>Đổi mật khẩu</span>
        </Button>
      </div>

      <div className="p-5 sm:p-6">
        <div className="mb-5 divide-y divide-light-green/60 rounded-xl border border-light-green/80 bg-pale-green/40 px-4">
          <InfoRow label="Tên đăng nhập" value={`@${user.username}`} />
          <InfoRow label="Vai trò tài khoản" value={getRoleLabel(user.role)} />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormInput
            id="profile-full-name"
            label="Họ và tên"
            required
            icon={User}
            autoComplete="name"
            placeholder="Nhập họ và tên"
            value={form.fullName}
            onChange={(e) => handleChange("fullName", e.target.value)}
            error={fieldErrors.fullName}
          />

          <FormInput
            id="profile-phone"
            type="tel"
            inputMode="numeric"
            label="Số điện thoại"
            required
            icon={Phone}
            autoComplete="tel"
            placeholder="Ví dụ: 0912345678"
            value={form.phone}
            onChange={(e) => handleChange("phone", e.target.value)}
            error={fieldErrors.phone}
          />

          <FormInput
            id="profile-email"
            type="email"
            label="Email"
            icon={Mail}
            autoComplete="email"
            placeholder="example@gmail.com"
            value={form.email}
            onChange={(e) => handleChange("email", e.target.value)}
            error={fieldErrors.email}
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

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={isSaving || !hasChanges} className="w-full sm:w-auto">
              {isSaving ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Đang lưu...</span>
                </>
              ) : (
                <>
                  <Save className="size-4 text-champagne" />
                  <span>Lưu thay đổi</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}