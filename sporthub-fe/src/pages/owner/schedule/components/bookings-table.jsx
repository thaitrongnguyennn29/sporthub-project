import { CheckCircle2, ClipboardList, Eye, Trash2 } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import DashboardTable from "../../../../components/ui/dashboard-table";
import { formatShortDate } from "../../../../utils/date-utils";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

const BOOKING_TABLE_COLUMNS = [
  { key: "customer", label: "Mã đơn & Khách", className: "w-[28%] pl-5 pr-4 py-3.5" },
  { key: "slot", label: "Sân & Lịch đá", className: "w-[22%] px-4 py-3.5 text-center whitespace-nowrap" },
  { key: "amount", label: "Thanh toán", className: "w-[18%] px-4 py-3.5 text-right whitespace-nowrap" },
  { key: "status", label: "Trạng thái", className: "w-[16%] px-4 py-3.5 text-center whitespace-nowrap" },
  { key: "actions", label: "Thao tác", className: "w-px pl-4 pr-5 py-3.5 text-center whitespace-nowrap" },
];

function getBookingDisplayBadge(booking) {
  if (booking.status === "PENDING") return { label: "Giữ chỗ QR", tone: "info" };
  if (booking.status === "CANCELLED") return { label: "Đã hủy", tone: "neutral" };
  if (booking.status === "EXPIRED") return { label: "Hết hạn", tone: "neutral" };
  if (booking.paymentStatus === "PAID") return { label: "Đã thu đủ", tone: "success" };
  if (booking.paymentStatus === "PARTIALLY_PAID") return { label: "Đã cọc", tone: "warning" };
  return { label: "Chưa thu", tone: "danger" };
}

// ===== BẢNG THUẦN HIỂN THỊ DANH SÁCH ĐƠN ĐẶT SÂN =====
export default function BookingsTable({
  bookings = [],
  hasActiveFilter = false,
  onViewDetail,
  onRequestMarkPaid,
  onRequestCancel,
}) {
  return (
    <DashboardTable
      columns={BOOKING_TABLE_COLUMNS}
      isEmpty={bookings.length === 0}
      emptyIcon={ClipboardList}
      emptyTitle={hasActiveFilter ? "Không tìm thấy đơn phù hợp" : "Chưa có đơn đặt sân"}
      emptyDescription={
        hasActiveFilter
          ? "Thử thay đổi bộ lọc trạng thái, ngày thi đấu hoặc từ khóa tìm kiếm."
          : "Các đơn khách đặt trực tuyến hoặc đơn bạn tạo thủ công sẽ xuất hiện tại đây."
      }
      minWidthClass="min-w-[960px]"
      fillHeight
    >
      {bookings.map((booking) => {
        const badgeMeta = getBookingDisplayBadge(booking);
        const remaining = Number(booking.remainingAmount || 0);
        const canMarkPaid =
          booking.status === "CONFIRMED" && booking.paymentStatus !== "PAID";
        const canCancel =
          booking.status === "CONFIRMED" &&
          booking.paymentStatus === "UNPAID" &&
          Number(booking.paidAmount || 0) === 0;

        return (
          <tr
            key={booking.id}
            className={`transition-colors hover:bg-page/80 ${
              canMarkPaid ? "bg-amber-50/35" : ""
            }`}
          >
            {/* Cột 1: Mã đơn & thông tin khách */}
            <td className="pl-5 pr-4 py-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-semibold tracking-wide text-forest tabular-nums">
                  {booking.bookingCode}
                </span>
                <Badge
                  tone={booking.isManualBooking ? "neutral" : "forest"}
                  shape="rounded"
                  size="xs"
                >
                  {booking.isManualBooking ? "Tại sân" : "Trực tuyến"}
                </Badge>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                <span className="font-semibold text-ink">{booking.customerName}</span>
                <span aria-hidden="true" className="size-1 rounded-full bg-emerald/40" />
                <span className="tabular-nums">{booking.customerPhone}</span>
              </div>
            </td>

            {/* Cột 2: Sân con & khung giờ đá */}
            <td className="px-4 py-3.5 text-center whitespace-nowrap">
              <p className="text-sm font-semibold text-forest">
                {booking.subFieldName}
                {booking.fieldType && (
                  <span className="ml-1 text-xs font-medium text-ink-muted">
                    ({booking.fieldType})
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                {formatShortDate(booking.bookingDate)}{" "}
                <strong className="font-semibold text-forest">
                  {booking.startTime} – {booking.endTime}
                </strong>
              </p>
            </td>

            {/* Cột 3: Tiền tổng & còn thu */}
            <td className="px-4 py-3.5 text-right whitespace-nowrap tabular-nums">
              <p className="font-semibold text-forest">
                {formatCurrencyVnd(booking.totalAmount)}
              </p>
              {booking.status === "CONFIRMED" && remaining > 0 ? (
                <p className="mt-0.5 text-[11px] font-semibold text-amber-700">
                  Còn {formatCurrencyVnd(remaining)}
                </p>
              ) : booking.status === "CONFIRMED" ? (
                <p className="mt-0.5 text-[11px] font-semibold text-emerald">Đã thu đủ</p>
              ) : (
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  Đã thu {formatCurrencyVnd(booking.paidAmount)}
                </p>
              )}
            </td>

            {/* Cột 4: Trạng thái đơn */}
            <td className="px-4 py-3.5 text-center whitespace-nowrap">
              <Badge tone={badgeMeta.tone} dot>
                {badgeMeta.label}
              </Badge>
            </td>

            {/* Cột 5: Thao tác trực tiếp trên dòng (khóa bề rộng chống giật bảng) */}
            <td className="w-px pl-4 pr-5 py-3.5 text-center whitespace-nowrap">
              <div className="inline-flex w-[232px] items-center justify-center gap-1.5">
                {canMarkPaid && (
                  <Button size="xs" onClick={() => onRequestMarkPaid(booking)}>
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    <span>Thu tiền</span>
                  </Button>
                )}

                {canCancel && (
                  <button
                    type="button"
                    aria-label={`Hủy đơn ${booking.bookingCode}`}
                    title="Hủy đơn chưa thanh toán"
                    onClick={() => onRequestCancel(booking)}
                    className="inline-flex size-8 items-center justify-center rounded-lg border border-light-green bg-white text-ink-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                )}

                <Button variant="secondary" size="xs" onClick={() => onViewDetail(booking)}>
                  <Eye className="size-3.5" aria-hidden="true" />
                  <span>Chi tiết</span>
                </Button>
              </div>
            </td>
          </tr>
        );
      })}
    </DashboardTable>
  );
}