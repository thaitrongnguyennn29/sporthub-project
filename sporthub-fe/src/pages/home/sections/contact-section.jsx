import { useState } from "react";
import { Building2, CheckCircle2, Loader2, Mail, Phone, Send, User, Users } from "lucide-react";
import Button from "../../../components/ui/button";
import FormInput from "../../../components/ui/form-input";
import Toast from "../../../components/ui/toast";
import { useAuth } from "../../../hooks/use-auth";
import { createSupportTicket } from "../../../services/support-api";

// ===== SECTION 6: KẾT NỐI & HỢP TÁC =====
export default function ContactSection() {
  const { user } = useAuth();
  const [categoryDraft, setCategoryDraft] = useState(null);
  const [draft, setDraft] = useState({
    senderName: null,
    senderPhone: null,
    senderEmail: null,
    content: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const category = categoryDraft ?? (user?.role === "FIELD_OWNER" ? "OWNER_PARTNER" : "GENERAL");
  const isPartner = category === "OWNER_PARTNER";
  const senderName = draft.senderName ?? user?.fullName ?? "";
  const senderPhone = draft.senderPhone ?? user?.phone ?? "";
  const senderEmail = draft.senderEmail ?? user?.email ?? "";

  const updateField = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    if (submitError) setSubmitError("");
  };

  const selectCategory = (nextCategory) => {
    setCategoryDraft(nextCategory);
    if (submitError) setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError("");
    setIsSubmitting(true);
    try {
      await createSupportTicket({
        category,
        senderName,
        senderPhone,
        senderEmail,
        content: draft.content,
      });
      setDraft((prev) => ({ ...prev, content: "" }));
      setToastMessage("Đã gửi yêu cầu thành công! Đội ngũ SPORTHUB đã tiếp nhận.");
    } catch (err) {
      setSubmitError(err.message || "Không thể gửi yêu cầu lúc này, vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const tabClass = (isActive) =>
    `flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 font-heading text-sm sm:text-base font-bold tracking-wide transition-all cursor-pointer disabled:opacity-60 ${
      isActive ? "bg-emerald text-white shadow-xs" : "text-forest hover:bg-light-green/60"
    }`;

  return (
    <section
      id="contact"
      aria-labelledby="tieu-de-ket-noi"
      className="scroll-mt-14 lg:scroll-mt-20 border-t border-light-green/70 bg-mint py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-light-green bg-page shadow-[0_12px_32px_rgba(14,36,31,0.08)] lg:grid lg:grid-cols-12">
          {/* ===== 1. CỘT TRÁI: THÔNG TIN KẾT NỐI & ĐỐI TÁC ===== */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-linear-to-br from-forest to-dark-emerald p-8 text-white sm:p-10 lg:col-span-5">
            <svg
              aria-hidden="true"
              viewBox="0 0 200 200"
              fill="none"
              className="pointer-events-none absolute -bottom-12 -right-12 h-56 w-56 text-white/5"
            >
              <rect x="10" y="10" width="180" height="180" rx="12" stroke="currentColor" strokeWidth="4" />
              <circle cx="100" cy="100" r="45" stroke="currentColor" strokeWidth="4" />
              <line x1="100" y1="10" x2="100" y2="190" stroke="currentColor" strokeWidth="4" />
            </svg>

            <div className="relative z-10">
              <span className="inline-flex items-center gap-2 rounded-full border border-champagne/35 bg-white/5 px-3.5 py-1 font-body text-xs font-semibold uppercase tracking-wider text-champagne">
                Hỗ trợ & Hợp tác đối tác
              </span>
              <h2
                id="tieu-de-ket-noi"
                className="mt-4 font-heading text-3xl font-bold uppercase leading-none tracking-wide sm:text-4xl lg:text-5xl"
              >
                Kết nối cùng <span className="text-champagne">SPORTHUB</span>
              </h2>
              <p className="mt-4 font-body text-sm leading-relaxed text-light-green">
                Bạn cần hỗ trợ tìm sân, giải đáp về lịch đặt hoặc là Chủ sân tại TP.HCM muốn quản lý
                lịch trống trực tuyến? Hãy để lại lời nhắn cho đội ngũ SPORTHUB.
              </p>

              <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-6 font-body text-xs text-pale-green sm:text-sm">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 size={16} className="shrink-0 text-champagne" />
                  <span>Hỗ trợ người chơi tra cứu lịch trống nhanh chóng</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 size={16} className="shrink-0 text-champagne" />
                  <span>Cung cấp công cụ quản lý sân con & chống đặt trùng giờ</span>
                </li>
              </ul>
            </div>

            <div className="relative z-10 mt-8 grid grid-cols-1 gap-3 border-t border-white/10 pt-6 sm:grid-cols-2 lg:grid-cols-1">
              <div className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-champagne/20 text-champagne">
                  <Phone size={18} />
                </div>
                <div>
                  <p className="font-body text-xs uppercase tracking-wider text-soft-green">Hotline hỗ trợ</p>
                  <p className="font-body text-sm font-bold text-white">028 3896 8641</p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-champagne/20 text-champagne">
                  <Mail size={18} />
                </div>
                <div>
                  <p className="font-body text-xs uppercase tracking-wider text-soft-green">Email liên hệ</p>
                  <p className="font-body text-sm font-bold text-white">lienhe@sporthub.vn</p>
                </div>
              </div>
            </div>
          </div>

          {/* ===== 2. CỘT PHẢI: BIỂU MẪU GỬI YÊU CẦU ===== */}
          <div className="p-8 sm:p-10 lg:col-span-7">
            <h3 className="font-heading text-2xl font-bold uppercase tracking-tight text-forest sm:text-3xl">
              Gửi yêu cầu của bạn
            </h3>
            <p className="mt-1 font-body text-xs text-ink-muted sm:text-sm">
              Chọn vai trò của bạn để SPORTHUB hỗ trợ đúng nhu cầu nhanh nhất.
            </p>

            <div
              role="group"
              aria-label="Chọn vai trò liên hệ"
              className="mt-5 grid grid-cols-2 gap-2.5 rounded-xl bg-pale-green p-1.5"
            >
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => selectCategory("GENERAL")}
                className={tabClass(!isPartner)}
              >
                <Users size={16} />
                <span>Người chơi</span>
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => selectCategory("OWNER_PARTNER")}
                className={tabClass(isPartner)}
              >
                <Building2 size={16} />
                <span>Chủ sân</span>
              </button>
            </div>

            <p className="mt-2.5 font-body text-xs text-muted-emerald">
              {isPartner
                ? "Hỗ trợ vận hành, đối soát sân hiện có hoặc đăng ký hợp tác đưa sân mới lên SPORTHUB"
                : "Hỗ trợ tìm sân, giải đáp lịch đặt hoặc phản hồi dịch vụ"}
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput
                  id="ho-ten-lien-he"
                  label="Họ và tên"
                  required
                  icon={User}
                  disabled={isSubmitting}
                  value={senderName}
                  onChange={(e) => updateField("senderName", e.target.value)}
                  placeholder="Nhập họ và tên của bạn"
                />
                <FormInput
                  id="so-dien-thoai-lien-he"
                  label="Số điện thoại"
                  type="tel"
                  required
                  icon={Phone}
                  disabled={isSubmitting}
                  value={senderPhone}
                  onChange={(e) => updateField("senderPhone", e.target.value)}
                  placeholder="Số điện thoại liên hệ"
                />
              </div>

              <FormInput
                id="email-lien-he"
                label="Email nhận phản hồi"
                type="email"
                icon={Mail}
                disabled={isSubmitting}
                value={senderEmail}
                onChange={(e) => updateField("senderEmail", e.target.value)}
                placeholder="Nhập email nếu muốn nhận phản hồi qua hộp thư"
              />

              <FormInput
                id="noi-dung-lien-he"
                label="Nội dung trao đổi"
                rows={3}
                required
                disabled={isSubmitting}
                value={draft.content}
                onChange={(e) => updateField("content", e.target.value)}
                placeholder={
                  isPartner
                    ? "Ví dụ: Cần hỗ trợ cấu hình bảng giá, đối soát đơn đặt hoặc đăng ký hợp tác sân mới..."
                    : "Ví dụ: Mình cần tìm sân 7 người tại Phường Tân Thuận vào tối thứ 5 hàng tuần..."
                }
              />

              {submitError && (
                <p role="alert" className="font-body text-xs font-semibold text-red-600">
                  {submitError}
                </p>
              )}

              <Button type="submit" size="lg" disabled={isSubmitting} className="h-12 w-full shadow-xs">
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin text-champagne" />
                    <span>Đang gửi yêu cầu...</span>
                  </>
                ) : (
                  <>
                    <Send
                      size={16}
                      className="text-champagne transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                    <span>Gửi yêu cầu hỗ trợ</span>
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>

      <Toast message={toastMessage} onClose={() => setToastMessage("")} />
    </section>
  );
}