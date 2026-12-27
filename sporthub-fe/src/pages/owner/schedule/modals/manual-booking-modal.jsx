import { useState } from "react";
import { AlertCircle, CalendarDays, Loader2, Phone, User } from "lucide-react";
import Button from "../../../../components/ui/button";
import FormInput from "../../../../components/ui/form-input";
import Modal from "../../../../components/ui/modal";
import ToggleSwitch from "../../../../components/ui/toggle-switch";
import { formatWeekdayAndDate } from "../../../../utils/datetime-utils";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

const PHONE_REGEX = /^0[35789][0-9]{8}$/;

const EMPTY_FORM = {
  customerName: "",
  customerPhone: "",
  note: "",
  markPaidNow: false,
};

// ===== MODAL TẠO ĐƠN THỦ CÔNG (ĐT / ZALO / TẠI SÂN) =====
export default function ManualBookingModal({
  target,
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setSubmitError("");
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (submitError) setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!target) return;

    const trimmedName = form.customerName.trim();
    const trimmedPhone = form.customerPhone.trim();
    const trimmedNote = form.note.trim();

    const nextErrors = {};
    if (trimmedName.length < 2 || trimmedName.length > 150) {
      nextErrors.customerName = "Họ và tên khách từ 2 đến 150 ký tự.";
    }
    if (!PHONE_REGEX.test(trimmedPhone)) {
      nextErrors.customerPhone = "Số điện thoại gồm 10 chữ số (vd: 0912345678).";
    }
    if (trimmedNote.length > 500) {
      nextErrors.note = "Ghi chú tối đa 500 ký tự.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitError("");
    try {
      await onSubmit({
        subFieldId: target.subField.id,
        pricingRuleId: target.slot.id,
        bookingDate: target.date,
        customerName: trimmedName,
        customerPhone: trimmedPhone,
        note: trimmedNote || null,
        markPaidNow: form.markPaidNow,
      });
    } catch (err) {
      setSubmitError(err.message || "Không thể tạo đơn đặt sân. Vui lòng thử lại.");
    }
  };

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      onAfterClose={resetForm}
      closeDisabled={isSubmitting}
      labelledBy="manual-booking-modal-title"
      title="Tạo đơn đặt trực tiếp"
      description="Ghi nhận lịch khách đặt qua điện thoại, Zalo hoặc đến trực tiếp tại sân."
      maxWidth="max-w-lg"
    >
      {target && (
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {/* 1. Khối tóm tắt ca đặt đã chọn từ lưới */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-light-green bg-page/75 px-4 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-body text-xs font-bold text-forest">
                <span>{target.subField.name}</span>
                <span aria-hidden="true" className="size-1 rounded-full bg-emerald/50" />
                <span className="text-emerald">{target.subField.fieldType}</span>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 font-body text-xs text-ink-muted tabular-nums">
                <CalendarDays className="size-3.5 text-emerald" aria-hidden="true" />
                <span>{formatWeekdayAndDate(target.date)}</span>
                <span aria-hidden="true" className="size-1 rounded-full bg-emerald/40" />
                <strong className="font-semibold text-forest">
                  {target.slot.startTime} – {target.slot.endTime}
                </strong>
              </p>
            </div>

            <div className="text-right tabular-nums">
              <p className="font-body text-[11px] font-medium text-ink-muted">Giá thuê ca</p>
              <p className="font-heading text-xl font-bold text-forest">
                {formatCurrencyVnd(target.slot.price)}
              </p>
            </div>
          </div>

          {/* 2. Thông tin khách đặt */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <FormInput
              id="manual-customer-name"
              label="Tên khách hàng"
              required
              icon={User}
              placeholder="Nguyễn Văn A"
              value={form.customerName}
              error={errors.customerName}
              onChange={(e) => handleFieldChange("customerName", e.target.value)}
            />

            <FormInput
              id="manual-customer-phone"
              label="Số điện thoại"
              required
              icon={Phone}
              inputMode="numeric"
              placeholder="0912345678"
              value={form.customerPhone}
              error={errors.customerPhone}
              onChange={(e) => handleFieldChange("customerPhone", e.target.value)}
            />
          </div>

          {/* 3. Ghi chú ngắn */}
          <div>
            <label
              htmlFor="manual-booking-note"
              className="mb-1.5 block font-body text-xs font-bold text-forest"
            >
              Ghi chú{" "}
              <span className="font-medium text-ink-muted">(không bắt buộc)</span>
            </label>
            <textarea
              id="manual-booking-note"
              rows={2}
              value={form.note}
              onChange={(e) => handleFieldChange("note", e.target.value)}
              placeholder="VD: Khách quen đặt qua Zalo, mượn thêm áo bib..."
              className="w-full resize-none rounded-xl border border-light-green bg-white px-3.5 py-2.5 font-body text-base sm:text-sm text-ink placeholder:text-ink-muted/55 transition-colors hover:border-soft-green focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/20"
            />
            {errors.note && (
              <p className="mt-1 font-body text-xs font-semibold text-red-600">{errors.note}</p>
            )}
          </div>

          {/* 4. Trạng thái thu tiền ngay bằng ToggleSwitch */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-light-green bg-page/55 px-4 py-3">
            <div className="min-w-0">
              <p className="font-body text-xs font-bold text-forest">
                Khách đã thanh toán đủ ngay
              </p>
              <p className="mt-0.5 font-body text-xs text-ink-muted">
                {form.markPaidNow
                  ? "Đơn sẽ ghi nhận Đã thu đủ ngay khi tạo."
                  : "Để ở trạng thái Chưa thu để xác nhận khi khách đá xong."}
              </p>
            </div>
            <ToggleSwitch
              checked={form.markPaidNow}
              disabled={isSubmitting}
              ariaLabel="Khách đã thanh toán đủ ngay"
              onChange={(nextChecked) => handleFieldChange("markPaidNow", nextChecked)}
            />
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 font-body text-xs font-semibold text-red-700"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          {/* 5. Thanh nút thao tác */}
          <div className="flex items-center justify-end gap-2 border-t border-light-green/70 pt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              <span>{isSubmitting ? "Đang tạo đơn..." : "Xác nhận tạo đơn"}</span>
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}