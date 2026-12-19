import { ArrowRight, Calendar, Clock, Layers, MapPin } from "lucide-react";
import Button from "../../../components/ui/button";
import FieldImage from "../../../components/ui/field-image";
import { getBookingStatusMeta, getPaymentStatusMeta } from "../../../utils/booking-status";
import { formatWeekdayAndDate } from "../../../utils/date-utils";
import { formatCurrencyVnd } from "../../../utils/format-utils";

function formatCreatedAt(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${hours}:${minutes} ${day}/${month}/${date.getFullYear()}`;
}

// ===== THẺ HIỂN THỊ 1 ĐƠN TRONG LỊCH SỬ ĐẶT SÂN =====
export default function BookingHistoryCard({ booking }) {
  const statusMeta = getBookingStatusMeta(booking.status);
  const paymentMeta = getPaymentStatusMeta(booking.paymentStatus, booking.paymentMethod);
  const remainingAmount = Math.max(0, (booking.totalAmount || 0) - (booking.paidAmount || 0));
  const isPending = booking.status === "PENDING";

  return (
    <article className="overflow-hidden rounded-2xl border border-light-green bg-white shadow-xs transition-shadow hover:shadow-md">
      {/* 1. Thanh tiêu đề mã đơn & trạng thái */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-green/70 bg-pale-green/60 px-4 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-2 font-body text-xs text-ink-muted">
          <span>
            Mã đơn:{" "}
            <strong className="font-semibold tracking-wide text-forest">
              {booking.bookingCode}
            </strong>
          </span>
          {booking.createdAt && (
            <>
              <span aria-hidden="true" className="size-1 rounded-full bg-emerald/50" />
              <span className="tabular-nums">Đặt lúc {formatCreatedAt(booking.createdAt)}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 font-body text-xs font-semibold ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
          {booking.status === "CONFIRMED" && (
            <span
              className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 font-body text-xs font-semibold ${paymentMeta.badgeClass}`}
            >
              {paymentMeta.label}
            </span>
          )}
        </div>
      </div>

      {/* 2. Nội dung chính: Ảnh sân + Thông tin trận | Ngăn dọc | Tiền & Hành động */}
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-stretch sm:justify-between sm:gap-5 sm:p-5">
        {/* 2.1. Cột trái & giữa: Ảnh tự căng khớp chiều cao 4 dòng chữ */}
        <div className="flex min-w-0 flex-1 items-stretch gap-3.5 sm:gap-4">
          <div className="h-24 w-28 shrink-0 overflow-hidden rounded-xl border border-light-green/80 sm:h-auto sm:min-h-[104px] sm:w-36">
            <FieldImage
              src={booking.fieldCoverImage}
              alt={booking.fieldName}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-0.5">
            <div className="space-y-1">
              <h2 className="font-heading text-lg font-bold uppercase leading-tight tracking-wide text-forest truncate sm:text-xl">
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
        <div className="flex flex-row items-center justify-between gap-3 border-t border-light-green/70 pt-3 sm:min-w-[188px] sm:shrink-0 sm:flex-col sm:items-end sm:justify-between sm:border-t-0 sm:border-l sm:border-light-green/70 sm:pt-0.5 sm:pb-0.5 sm:pl-6 sm:text-right">
          <div>
            <p className="font-body text-xs text-ink-muted">Tổng tiền sân</p>
            <p className="mt-0.5 font-heading text-2xl font-bold leading-none text-forest tabular-nums">
              {formatCurrencyVnd(booking.totalAmount)}
            </p>
            {booking.status === "CONFIRMED" && booking.paidAmount > 0 && (
              <p className="mt-1 font-body text-xs text-ink-muted tabular-nums">
                Đã trả {formatCurrencyVnd(booking.paidAmount)}
                {remainingAmount > 0 ? ` • Còn ${formatCurrencyVnd(remainingAmount)}` : ""}
              </p>
            )}
          </div>

          <Button
            variant={isPending ? "gold" : "secondary"}
            size="sm"
            to={`/booking/${encodeURIComponent(booking.bookingCode)}`}
            className="shrink-0"
          >
            <span>{isPending ? "Tiếp tục thanh toán" : "Xem chi tiết"}</span>
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </article>
  );
}