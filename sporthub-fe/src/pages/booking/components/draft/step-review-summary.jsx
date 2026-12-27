import { AlertCircle, ArrowLeft, ArrowRight, Loader2, Pencil } from "lucide-react";
import { formatSlotTimeRange, formatWeekdayAndDate } from "../../../../utils/datetime-utils";
import { formatCurrencyVnd } from "../../../../utils/format-utils";
import InfoRow from "../../../../components/ui/info-row";
import Button from "../../../../components/ui/button";

// ===== 2. BƯỚC 3: XÁC NHẬN THÔNG TIN TÓM TẮT =====
export default function StepReviewSummary({
  field,
  selectedDate,
  selectedBooking,
  contactInfo,
  isSubmitting = false,
  errorMessage = "",
  onEditField,
  onEditContact,
  onConfirm,
}) {
  const { subField, slot, price } = selectedBooking;
  const depositPercent = slot.depositPercent ?? 30;
  const allowPayLater = !slot.isPeakHour && slot.allowPayLater !== false;
  const depositEstimate = Math.round((price * depositPercent) / 100 / 1000) * 1000;

  return (
    <div className="overflow-hidden rounded-2xl border border-light-green bg-white shadow-[0_2px_8px_rgba(24,56,45,0.04)]">
      {/* 2.1. Tiêu đề */}
      <div className="border-b border-light-green/70 px-5 py-4 sm:px-6">
        <h1 className="font-heading text-2xl font-bold uppercase tracking-wide text-forest">
          Xác nhận thông tin đặt sân
        </h1>
        <p className="mt-1 font-body text-sm text-ink-muted">
          Kiểm tra thông tin sân, khung giờ và thông tin liên hệ.
        </p>
      </div>

      {/* 2.2. Nội dung rà soát 2 khối song song (7 + 5 trên desktop) */}
      <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-12">
        {/* Khối 1: Thông tin sân & ca thi đấu */}
        <section
          aria-label="Thông tin sân và khung giờ"
          className="h-full rounded-xl border border-light-green/80 bg-page/60 px-4 py-3.5 lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-2 border-b border-light-green/70 pb-2.5">
            <h2 className="font-heading text-lg font-bold uppercase tracking-wide text-forest">
              1. Thông tin sân & khung giờ
            </h2>
            <button
              type="button"
              onClick={onEditField}
              className="group inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-body text-xs font-bold text-emerald transition-colors hover:text-forest cursor-pointer"
            >
              <Pencil size={12} />
              <span className="group-hover:underline underline-offset-2">Đổi ca</span>
            </button>
          </div>

          <div className="divide-y divide-light-green/60">
            <InfoRow label="Sân bóng" value={field.name} />
            <InfoRow label="Địa chỉ" value={field.address} />
            <InfoRow label="Sân con" value={`${subField.name} (${subField.type})`} />
            <InfoRow label="Ngày thi đấu" value={formatWeekdayAndDate(selectedDate)} />
            <InfoRow
              label="Khung giờ"
              value={formatSlotTimeRange(slot.startTime, slot.endTime)}
            />
            <InfoRow
              label="Tổng tiền dự tính"
              value={
                <span className="inline-flex flex-col items-end gap-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-2">
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <span>{formatCurrencyVnd(price)}</span>
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 rounded-full bg-emerald/75"
                    />
                    <span>{slot.isPeakHour ? "Giờ vàng" : "Giờ thường"}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="hidden sm:inline-block size-1.5 shrink-0 rounded-full bg-emerald/75"
                  />
                  <span className="text-xs font-medium text-ink-muted sm:text-sm sm:font-semibold sm:text-forest">
                    {!allowPayLater
                      ? `cọc tối thiểu ${formatCurrencyVnd(depositEstimate)}`
                      : "hỗ trợ trả sau 0đ"}
                  </span>
                </span>
              }
            />
          </div>
        </section>

        {/* Khối 2: Thông tin người đặt */}
        <section
          aria-label="Thông tin người đặt sân"
          className="h-full rounded-xl border border-light-green/80 bg-page/60 px-4 py-3.5 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-light-green/70 pb-2.5">
            <h2 className="font-heading text-lg font-bold uppercase tracking-wide text-forest">
              2. Thông tin người đặt
            </h2>
            <button
              type="button"
              onClick={onEditContact}
              className="group inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-body text-xs font-bold text-emerald transition-colors hover:text-forest cursor-pointer"
            >
              <Pencil size={12} />
              <span className="group-hover:underline underline-offset-2">Chỉnh sửa</span>
            </button>
          </div>

          <div className="divide-y divide-light-green/60">
            <InfoRow label="Họ và tên" value={contactInfo.fullName} />
            <InfoRow label="Số điện thoại" value={contactInfo.phone} />
            {contactInfo.email && (
              <InfoRow label="Email" value={contactInfo.email} />
            )}
            <InfoRow
              label="Ghi chú"
              value={contactInfo.note || "Không có ghi chú"}
              valueClassName={contactInfo.note ? "text-forest" : "text-ink-muted font-medium"}
            />
          </div>
        </section>
      </div>
      
      {errorMessage && (
        <div
          role="alert"
          className="mx-5 mb-4 sm:mx-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 font-body text-sm font-semibold text-red-700"
        >
          <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-500" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 2.3. Thanh nút điều hướng */}
      <div className="flex items-center justify-between gap-2.5 border-t border-light-green/70 bg-page/60 px-5 py-4 sm:px-6">
        <Button variant="secondary" onClick={onEditContact} disabled={isSubmitting} className="shrink-0">
          <ArrowLeft size={15} />
          <span>Quay lại</span>
        </Button>

        <Button onClick={onConfirm} disabled={isSubmitting} className="flex-1 sm:flex-none">
          {isSubmitting ? (
            <>
              <Loader2 size={15} className="animate-spin text-champagne" />
              <span>Đang xử lý...</span>
            </>
          ) : (
            <>
              <span>Tiếp tục</span>
              <ArrowRight className="h-4 w-4 text-champagne transition-transform group-hover:translate-x-1" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}