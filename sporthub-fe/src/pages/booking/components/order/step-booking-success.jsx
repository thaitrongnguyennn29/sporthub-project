import { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Home,
  Map,
  MapPin,
  Phone,
  Search,
  XCircle,
} from "lucide-react";
import { formatSlotTimeRange, formatWeekdayAndDate } from "../../../../utils/datetime-utils";
import { formatCurrencyVnd } from "../../../../utils/format-utils";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import ConfirmModal from "../../../../components/ui/confirm-modal";
import FieldImage from "../../../../components/ui/field-image";
import InfoRow from "../../../../components/ui/info-row";
import {
  getPaymentStatusMeta,
  getPlayerCancelState,
} from "../../../../utils/booking-status";

// ===== 2. BƯỚC 5: ĐẶT SÂN THÀNH CÔNG =====
export default function StepBookingSuccess({
  field,
  selectedDate,
  selectedBooking,
  contactInfo,
  bookingOrder,
  onCancelConfirmed,
}) {
  const [isCopiedCode, setIsCopiedCode] = useState(false);
  const copyTimerRef = useRef(null);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const { subField, slot } = selectedBooking;
  const paidAmount = bookingOrder.paidAmount || 0;
  const remainingAmount = Math.max(0, bookingOrder.totalAmount - paidAmount);
  const paymentMeta = getPaymentStatusMeta(
    bookingOrder.paymentStatus,
    bookingOrder.paymentMethod
  );
  const cancelState = getPlayerCancelState({
    ...bookingOrder,
    bookingDate: selectedDate,
    startTime: slot.startTime,
  });

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(bookingOrder.bookingCode);
    } catch {
      // Bỏ qua nếu trình duyệt chặn quyền clipboard
    }
    clearTimeout(copyTimerRef.current);
    setIsCopiedCode(true);
    copyTimerRef.current = setTimeout(() => setIsCopiedCode(false), 1500);
  };

  const handleConfirmCancel = async () => {
    if (!onCancelConfirmed || isCancelling) return;
    setIsCancelling(true);
    setCancelError("");
    try {
      await onCancelConfirmed();
      setIsCancelOpen(false);
    } catch (err) {
      setCancelError(err.message || "Không thể hủy đơn đặt sân này.");
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-light-green bg-white shadow-[0_2px_8px_rgba(24,56,45,0.04)]">
      {/* 2.1. Đầu thẻ: Thông báo thành công + Mã đơn + Trạng thái đơn */}
      <div className="border-b border-light-green/70 bg-page/70 px-5 py-6 text-center sm:px-6">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-emerald/25 bg-pale-green text-emerald">
          <CheckCircle2 size={30} />
        </span>

        <h1 className="mt-3 font-heading text-2xl sm:text-3xl font-bold uppercase tracking-wide text-forest">
          Đặt sân thành công
        </h1>
        <p className="mt-1 font-body text-sm text-ink-muted">
          Cảm ơn bạn đã đặt sân tại SPORTHUB. Vui lòng lưu lại mã đơn để đối chiếu khi nhận sân.
        </p>

        {/* Cụm badge Mã đơn + Trạng thái đơn + Trạng thái thanh toán */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 rounded-lg border border-light-green bg-white px-3 py-1.5 font-body text-xs font-bold text-forest transition-colors hover:border-emerald cursor-pointer"
          >
            <span>Mã đơn: {bookingOrder.bookingCode}</span>
            {isCopiedCode ? (
              <Check size={13} className="text-emerald" />
            ) : (
              <Copy size={13} className="text-ink-muted" />
            )}
          </button>

          <Badge tone="success" shape="rounded" size="md">
            Đã xác nhận
          </Badge>

          <Badge tone={paymentMeta.tone} shape="rounded" size="md">
            {paymentMeta.label}
          </Badge>
        </div>
      </div>

      {/* 2.2. Thân thẻ 1 cột gọn: Ảnh sân -> Chi tiết lịch & người đặt -> Tổng kết tiền */}
      <div className="space-y-4 p-5 sm:p-6">
        {/* Khối ảnh và thông tin cơ sở sân */}
        <div className="flex items-start gap-4 rounded-xl border border-light-green/80 bg-page/60 p-3.5">
          <FieldImage
            src={field.coverImage}
            alt={field.name}
            className="size-20 shrink-0 rounded-xl border border-light-green/70 object-cover"
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-heading text-lg font-bold uppercase leading-tight text-forest">
              {field.name}
            </h2>
            <p className="mt-1 flex items-start gap-1.5 font-body text-xs text-ink-muted">
              <MapPin size={13} className="mt-0.5 shrink-0 text-emerald" />
              <span>{field.address}</span>
            </p>
            {field.phone && (
              <p className="mt-1 flex items-center gap-1.5 font-body text-xs font-semibold text-forest">
                <Phone size={12} className="shrink-0 text-emerald" />
                <span>{field.phone}</span>
              </p>
            )}
          </div>
        </div>

        {/* Chi tiết lịch đá & người đặt */}
        <div className="divide-y divide-light-green/60 rounded-xl border border-light-green/80 bg-white px-4 py-1">
          <InfoRow label="Sân con" value={`${subField.name} (${subField.type})`} />
          <InfoRow label="Ngày thi đấu" value={formatWeekdayAndDate(selectedDate)} />
          <InfoRow
            label="Khung giờ"
            value={formatSlotTimeRange(slot.startTime, slot.endTime)}
          />
          <InfoRow
            label="Người đặt"
            value={
              <span className="inline-flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5">
                <span>{contactInfo.fullName}</span>
                <span
                  aria-hidden="true"
                  className="hidden sm:inline-block size-1.5 shrink-0 rounded-full bg-emerald/75"
                />
                <span className="tabular-nums">{contactInfo.phone}</span>
              </span>
            }
          />
          {contactInfo.email && <InfoRow label="Email" value={contactInfo.email} />}
          {contactInfo.note && <InfoRow label="Ghi chú" value={contactInfo.note} />}
        </div>

        {/* Tóm tắt thanh toán */}
        <div className="divide-y divide-light-green/60 rounded-xl border border-light-green/80 bg-page/60 px-4 py-1">
          <InfoRow
            label="Tổng tiền sân"
            value={formatCurrencyVnd(bookingOrder.totalAmount)}
          />
          <InfoRow
            label="Đã thanh toán"
            value={formatCurrencyVnd(paidAmount)}
          />
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <span className="shrink-0 font-body text-sm font-bold text-forest">
              Còn lại thanh toán tại sân
            </span>
            <span className="shrink-0 text-right font-heading text-2xl font-bold leading-none text-forest tabular-nums">
              {formatCurrencyVnd(remainingAmount)}
            </span>
          </div>
        </div>

        {/* Chính sách hủy đơn & hỗ trợ liên hệ sân */}
        {cancelState.mode !== "NONE" && (
          <div className="flex flex-col gap-3 rounded-xl border border-light-green/80 bg-page/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-body text-xs leading-relaxed text-ink-muted">
              {cancelState.reason}
            </p>

            {cancelState.mode === "CAN_CANCEL" && onCancelConfirmed && (
              <Button
                variant="dangerSoft"
                size="sm"
                onClick={() => {
                  setCancelError("");
                  setIsCancelOpen(true);
                }}
                className="shrink-0"
              >
                <XCircle size={15} />
                <span>Hủy đơn</span>
              </Button>
            )}

            {cancelState.mode === "CONTACT_OWNER" && field.phone && (
              <Button
                variant="secondary"
                size="sm"
                href={`tel:${field.phone.replace(/\s+/g, "")}`}
                className="shrink-0 text-forest"
              >
                <Phone size={14} className="text-emerald" />
                <span className="tabular-nums">Liên hệ sân ({field.phone})</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {/* 2.3. Thanh nút điều hướng cuối trang */}
      <div className="flex flex-col gap-2.5 border-t border-light-green/70 bg-page/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        {field.googleMapsUrl ? (
          <Button
            variant="secondary"
            href={field.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-forest"
          >
            <Map size={15} className="text-emerald" />
            <span>Mở Google Maps</span>
          </Button>
        ) : (
          <span />
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
          <Button variant="secondary" to="/fields">
            <Search size={15} />
            <span>Đặt thêm sân</span>
          </Button>

          <Button to="/home">
            <Home size={15} className="text-champagne" />
            <span>Về trang chủ</span>
          </Button>
        </div>
      </div>
      <ConfirmModal
        isOpen={isCancelOpen}
        title="Xác nhận hủy đơn đặt sân"
        description={`Bạn chắc chắn muốn hủy đơn ${bookingOrder.bookingCode} tại ${field.name} (${subField.name}, ${formatWeekdayAndDate(selectedDate)} lúc ${slot.startTime}–${slot.endTime})? Khung giờ sẽ được mở lại ngay.`}
        tone="danger"
        confirmLabel="Xác nhận hủy đơn"
        cancelLabel="Giữ lại đơn"
        isSubmitting={isCancelling}
        error={cancelError}
        onClose={() => !isCancelling && setIsCancelOpen(false)}
        onAfterClose={() => setCancelError("")}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}