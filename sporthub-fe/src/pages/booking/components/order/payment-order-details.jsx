import { formatWeekdayAndDate } from "../../../../utils/datetime-utils";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

// ===== KHUNG XỔ XUỐNG XEM NHANH CHI TIẾT ĐƠN Ở BƯỚC 4 =====
export default function PaymentOrderDetails({
  field,
  selectedDate,
  selectedBooking,
  contactInfo,
  totalAmount,
}) {
  return (
    <div className="grid grid-cols-1 gap-4 border-b border-light-green/70 bg-page/75 px-5 py-4 sm:grid-cols-2 sm:px-6 font-body text-sm">
      {/* Cột 1: Thông tin sân & khung giờ */}
      <div className="space-y-1.5">
        <p className="font-heading text-lg font-bold uppercase tracking-wide text-forest">
          Thông tin sân
        </p>
        <p className="text-ink-muted">
          Sân bóng: <strong className="font-semibold text-forest">{field.name}</strong>
        </p>
        <p className="text-ink-muted">
          Sân con:{" "}
          <strong className="font-semibold text-forest">
            {selectedBooking.subField.name} ({selectedBooking.subField.type})
          </strong>
        </p>
        <p className="flex flex-wrap items-center gap-1.5 text-ink-muted">
          <span>Thời gian:</span>
          <strong className="inline-flex flex-wrap items-center gap-1.5 font-semibold text-forest">
            <span>{formatWeekdayAndDate(selectedDate)}</span>
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 rounded-full bg-emerald/75"
            />
            <span>
              {selectedBooking.slot.startTime} – {selectedBooking.slot.endTime}
            </span>
          </strong>
        </p>
        <p className="text-ink-muted">
          Tổng tiền:{" "}
          <strong className="font-semibold text-forest">
            {formatCurrencyVnd(totalAmount)}
          </strong>
        </p>
      </div>

      {/* Cột 2: Thông tin người đặt */}
      <div className="space-y-1.5 border-t border-light-green/70 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
        <p className="font-heading text-lg font-bold uppercase tracking-wide text-forest">
          Thông tin người đặt
        </p>
        <p className="text-ink-muted">
          Họ và tên:{" "}
          <strong className="font-semibold text-forest">{contactInfo.fullName}</strong>
        </p>
        <p className="text-ink-muted">
          Số điện thoại:{" "}
          <strong className="font-semibold text-forest">{contactInfo.phone}</strong>
        </p>
        {contactInfo.email && (
          <p className="text-ink-muted">
            Email: <strong className="font-semibold text-forest">{contactInfo.email}</strong>
          </p>
        )}
        <p className="text-ink-muted">
          Ghi chú:{" "}
          <strong
            className={
              contactInfo.note ? "font-semibold text-forest" : "font-normal text-ink-muted"
            }
          >
            {contactInfo.note || "Không có ghi chú"}
          </strong>
        </p>
      </div>
    </div>
  );
}