import { CalendarDays, CheckCircle2, Clock3, Phone, Trash2, User } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import Modal from "../../../../components/ui/modal";
import { formatWeekdayAndDate } from "../../../../utils/datetime-utils";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

const STATUS_META = {
  CONFIRMED: { label: "Đã xác nhận", tone: "success" },
  PENDING: { label: "Đang giữ chỗ QR", tone: "info" },
  CANCELLED: { label: "Đã hủy", tone: "neutral" },
  EXPIRED: { label: "Hết hạn giữ chỗ", tone: "neutral" },
};

const PAYMENT_META = {
  PAID: { label: "Đã thu đủ", tone: "success" },
  PARTIALLY_PAID: { label: "Đã cọc", tone: "warning" },
  UNPAID: { label: "Chưa thu tiền", tone: "danger" },
};

// ===== MODAL CHI TIẾT ĐƠN ĐẶT SÂN (TỪ LƯỚI LỊCH HOẶC DANH SÁCH ĐƠN) =====
export default function BookingDetailModal({
  booking,
  onClose,
  onRequestMarkPaid,
  onRequestCancel,
}) {
  const statusMeta = STATUS_META[booking?.status] || STATUS_META.CONFIRMED;
  const paymentMeta = PAYMENT_META[booking?.paymentStatus] || PAYMENT_META.UNPAID;

  const canMarkPaid =
    booking?.status === "CONFIRMED" && booking?.paymentStatus !== "PAID";
  const canCancel =
    booking?.status === "CONFIRMED" &&
    booking?.paymentStatus === "UNPAID" &&
    Number(booking?.paidAmount || 0) === 0;

  return (
    <Modal
      isOpen={Boolean(booking)}
      onClose={onClose}
      labelledBy="booking-detail-modal-title"
      title="Chi tiết đơn đặt sân"
      headerExtra={
        booking && (
          <Badge tone={statusMeta.tone} dot size="xs">
            {statusMeta.label}
          </Badge>
        )
      }
      maxWidth="max-w-lg"
    >
      {booking && (
        <div className="space-y-4 px-6 py-5">
          {/* 1. Mã đơn + nguồn đặt */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-light-green bg-page/75 px-4 py-3">
            <div className="flex items-baseline gap-1.5">
              <span className="font-body text-xs font-medium text-ink-muted">Mã đơn:</span>
              <span className="font-heading text-lg font-bold leading-none tracking-wide text-forest tabular-nums">
                {booking.bookingCode}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={booking.isManualBooking ? "neutral" : "forest"} size="xs">
                {booking.isManualBooking ? "Đặt tại sân" : "Đặt trực tuyến"}
              </Badge>
              <Badge tone={paymentMeta.tone} dot size="xs">
                {paymentMeta.label}
              </Badge>
            </div>
          </div>

          {/* 2. Lịch đá & thông tin khách hàng */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-light-green/80 bg-white p-4 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="font-body text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Lịch thi đấu
              </p>
              <div className="flex items-center gap-2 font-body text-sm font-bold text-forest">
                <span>{booking.subFieldName}</span>
                {booking.fieldType && (
                  <>
                    <span aria-hidden="true" className="size-1 rounded-full bg-emerald/50" />
                    <span className="text-xs font-semibold text-emerald">{booking.fieldType}</span>
                  </>
                )}
              </div>
              <p className="flex items-center gap-1.5 font-body text-xs text-ink-muted tabular-nums">
                <CalendarDays className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                <span>{formatWeekdayAndDate(booking.bookingDate)}</span>
              </p>
              <p className="flex items-center gap-1.5 font-body text-xs font-semibold text-forest tabular-nums">
                <Clock3 className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                <span>
                  {booking.startTime} – {booking.endTime}
                </span>
              </p>
            </div>

            <div className="space-y-2 border-t border-light-green/60 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
              <p className="font-body text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Khách đặt sân
              </p>
              <p className="flex items-center gap-1.5 font-body text-sm font-bold text-forest">
                <User className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                <span className="truncate">{booking.customerName}</span>
              </p>
              <p className="flex items-center gap-1.5 font-body text-xs font-semibold text-ink tabular-nums">
                <Phone className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                <span>{booking.customerPhone}</span>
              </p>
              {booking.note && (
                <p className="rounded-lg bg-page/75 px-2.5 py-1.5 font-body text-xs text-ink-muted">
                  {booking.note}
                </p>
              )}
            </div>
          </div>

          {/* 3. Bảng tổng hợp số tiền */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-light-green/80 bg-page/55 p-3 text-center tabular-nums">
            <div>
              <p className="font-body text-[11px] text-ink-muted">Tổng giá trị</p>
              <p className="mt-0.5 font-body text-sm font-bold text-forest">
                {formatCurrencyVnd(booking.totalAmount)}
              </p>
            </div>
            <div className="border-x border-light-green/70">
              <p className="font-body text-[11px] text-ink-muted">Đã thu</p>
              <p className="mt-0.5 font-body text-sm font-bold text-emerald">
                {formatCurrencyVnd(booking.paidAmount)}
              </p>
            </div>
            <div>
              <p className="font-body text-[11px] text-ink-muted">Còn phải thu</p>
              <p
                className={`mt-0.5 font-body text-sm font-bold ${
                  Number(booking.remainingAmount || 0) > 0 ? "text-amber-700" : "text-ink-muted"
                }`}
              >
                {formatCurrencyVnd(booking.remainingAmount)}
              </p>
            </div>
          </div>

          {booking.status === "PENDING" && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 font-body text-xs text-sky-900">
              Khách đang trong thời gian giữ chỗ để chuyển khoản QR. Ca này sẽ tự động mở lại nếu quá hạn mà chưa thanh toán.
            </div>
          )}

          {/* 4. Thanh nút hành động (luôn căn gọn trên 1 hàng cả Mobile & Desktop) */}
          <div className="flex items-center justify-between gap-2 border-t border-light-green/70 pt-4">
            {canCancel ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => onRequestCancel(booking)}
                className="shrink-0"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>Hủy đơn</span>
              </Button>
            ) : (
              <div />
            )}

            <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:flex-initial">
              <span className={canCancel && canMarkPaid ? "hidden sm:inline-flex" : "shrink-0"}>
                <Button type="button" variant="secondary" size="sm" onClick={onClose}>
                  Đóng
                </Button>
              </span>
              {canMarkPaid && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onRequestMarkPaid(booking)}
                  className={
                    canCancel ? "flex-1 sm:flex-initial whitespace-nowrap" : "whitespace-nowrap"
                  }
                >
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Xác nhận <span className="hidden sm:inline">đã </span>thu đủ
                  </span>
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}