import { ArrowRight, Calendar, Clock, Layers, MapPin, Phone, XCircle } from "lucide-react";
import Badge from "../../../components/ui/badge";
import Button from "../../../components/ui/button";
import FieldImage from "../../../components/ui/field-image";
import {
  getBookingStatusMeta,
  getPaymentStatusMeta,
  getPlayerCancelState,
} from "../../../utils/booking-status";
import { formatDateTimeVi, formatWeekdayAndDate } from "../../../utils/datetime-utils";
import { formatCurrencyVnd } from "../../../utils/format-utils";

// ===== THẺ HIỂN THỊ 1 ĐƠN TRONG LỊCH SỬ ĐẶT SÂN =====
export default function BookingHistoryCard({ booking, onRequestCancel }) {
  const statusMeta = getBookingStatusMeta(booking.status);
  const paymentMeta = getPaymentStatusMeta(booking.paymentStatus, booking.paymentMethod);
  const cancelState = getPlayerCancelState(booking);
  const remainingAmount = Math.max(0, (booking.totalAmount || 0) - (booking.paidAmount || 0));
  const isPending = booking.status === "PENDING";

  return (
    <article className="overflow-hidden rounded-2xl border border-light-green bg-white shadow-xs transition-shadow hover:shadow-md">
      {/* 1. Thanh tiêu đề mã đơn & trạng thái */}
      <div className="flex flex-col gap-2 border-b border-light-green/70 bg-pale-green/60 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-body text-xs text-ink-muted sm:justify-start">
          <span>
            Mã đơn:{" "}
            <strong className="font-semibold tracking-wide text-forest">
              {booking.bookingCode}
            </strong>
          </span>
          {booking.createdAt && (
            <>
              <span
                aria-hidden="true"
                className="hidden sm:inline-block size-1 rounded-full bg-emerald/50"
              />
              <span className="tabular-nums">
                Đặt lúc {formatDateTimeVi(booking.createdAt, { fallback: "" })}
              </span>
            </>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <Badge tone={statusMeta.tone} shape="rounded">
            {statusMeta.label}
          </Badge>
          {booking.status === "CONFIRMED" && (
            <Badge tone={paymentMeta.tone} shape="rounded">
              {paymentMeta.label}
            </Badge>
          )}
        </div>
      </div>

      {/* 2. Nội dung chính: Ảnh sân + Thông tin trận | Ngăn dọc | Tiền & Hành động */}
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-stretch sm:justify-between sm:gap-5 sm:p-5">
        {/* 2.1. Cột trái & giữa: Xếp dọc trên Mobile để đọc trọn tên sân, ngang khớp chiều cao trên sm+ */}
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-stretch sm:gap-4">
          <div className="aspect-16/9 max-h-40 w-full shrink-0 overflow-hidden rounded-xl border border-light-green/80 sm:aspect-auto sm:max-h-none sm:h-auto sm:min-h-[104px] sm:w-36">
            <FieldImage
              src={booking.fieldCoverImage}
              alt={booking.fieldName}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-0.5">
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-bold uppercase leading-tight tracking-wide text-forest line-clamp-2 sm:truncate sm:text-xl">
                {booking.fieldName}
              </h2>

              {booking.fieldAddress && (
                <p className="flex items-center gap-1.5 font-body text-xs text-ink-muted">
                  <MapPin className="size-3.5 shrink-0 text-emerald" />
                  <span className="truncate">{booking.fieldAddress}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              {booking.subFieldName && (
                <p className="flex items-center gap-1.5 font-body text-xs font-semibold text-forest sm:text-sm">
                  <Layers className="size-3.5 shrink-0 text-emerald" />
                  <span>
                    {booking.subFieldName} ({booking.subFieldType})
                  </span>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-xs font-semibold text-forest sm:text-sm">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="size-3.5 shrink-0 text-emerald" />
                  {formatWeekdayAndDate(booking.bookingDate)}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="size-3.5 shrink-0 text-emerald" />
                  {booking.startTime} – {booking.endTime}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2.2. Cột phải: Đỉnh giá thẳng đỉnh tên sân, đáy nút thẳng đáy dòng ngày giờ */}
        <div className="flex flex-col gap-3 border-t border-light-green/70 pt-3 sm:min-w-[216px] sm:shrink-0 sm:items-end sm:justify-between sm:border-t-0 sm:border-l sm:border-light-green/70 sm:pt-0.5 sm:pb-0.5 sm:pl-6 sm:text-right">
          <div className="w-full sm:w-auto">
            <div className="flex items-baseline justify-between gap-2 sm:block">
              <p className="font-body text-xs text-ink-muted">Tổng tiền sân</p>
              <p className="font-heading text-2xl font-bold leading-none text-forest tabular-nums sm:mt-0.5">
                {formatCurrencyVnd(booking.totalAmount)}
              </p>
            </div>
            {booking.status === "CONFIRMED" && booking.paidAmount > 0 && (
              <p className="mt-1 flex flex-wrap items-center justify-end gap-x-1.5 gap-y-0.5 font-body text-xs text-ink-muted tabular-nums">
                <span>Đã trả {formatCurrencyVnd(booking.paidAmount)}</span>
                {remainingAmount > 0 && (
                  <>
                    <span
                      aria-hidden="true"
                      className="inline-block size-1 shrink-0 rounded-full bg-emerald/50"
                    />
                    <span>Còn {formatCurrencyVnd(remainingAmount)}</span>
                  </>
                )}
              </p>
            )}
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto sm:justify-end">
            {cancelState.mode === "CAN_CANCEL" && (
              <Button
                variant="dangerSoft"
                size="sm"
                onClick={() => onRequestCancel?.(booking)}
                className="flex-1 whitespace-nowrap sm:flex-initial"
              >
                <XCircle className="size-4" />
                <span>Hủy đơn</span>
              </Button>
            )}

            {cancelState.mode === "CONTACT_OWNER" && booking.fieldPhone && (
              <Button
                variant="secondary"
                size="sm"
                href={`tel:${booking.fieldPhone.replace(/[^\d+]/g, "")}`}
                title={cancelState.reason}
                className="flex-1 whitespace-nowrap text-forest sm:flex-initial"
              >
                <Phone className="size-3.5 text-emerald" />
                <span>Liên hệ sân</span>
              </Button>
            )}

            <Button
              variant={isPending ? "gold" : "secondary"}
              size="sm"
              to={`/booking/${encodeURIComponent(booking.bookingCode)}`}
              className="flex-1 whitespace-nowrap sm:flex-initial"
            >
              <span>{isPending ? "Tiếp tục thanh toán" : "Xem chi tiết"}</span>
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}