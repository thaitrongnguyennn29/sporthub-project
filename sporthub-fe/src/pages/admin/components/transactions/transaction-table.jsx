import { AlertTriangle, ReceiptText } from "lucide-react";
import DashboardTable from "../../../../components/ui/dashboard-table";
import { getBookingStatusMeta } from "../../../../utils/booking-status";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

// ===== 1. CẤU HÌNH CỘT & NHÃN TRẠNG THÁI ĐỐI SOÁT =====
const TRANSACTION_COLUMNS = [
  { label: "Giao dịch & Nội dung CK", className: "w-[24%] pl-5 pr-4 py-3.5" },
  { label: "Đơn đặt sân", className: "w-[18%] px-4 py-3.5 text-center whitespace-nowrap" },
  { label: "Số tiền nhận", className: "w-[18%] px-4 py-3.5 text-right whitespace-nowrap" },
  { label: "Kết quả đối soát", className: "w-[22%] px-4 py-3.5 text-center whitespace-nowrap" },
  { label: "Thời gian nhận", className: "w-[18%] pl-4 pr-5 py-3.5 text-right whitespace-nowrap" },
];

function getTransactionStatusMeta(status, isOverpaid) {
  if (status === "CONFIRMED" && isOverpaid) {
    return {
      label: "Chuyển dư tiền",
      dotClass: "bg-amber-500",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  if (status === "CONFIRMED") {
    return {
      label: "Hợp lệ",
      dotClass: "bg-emerald-500",
      badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    };
  }
  if (status === "INSUFFICIENT_AMOUNT") {
    return {
      label: "Chuyển thiếu tiền",
      dotClass: "bg-red-500",
      badgeClass: "border-red-200 bg-red-50 text-red-700",
    };
  }
  if (status === "BOOKING_NOT_FOUND") {
    return {
      label: "Sai mã đơn",
      dotClass: "bg-red-500",
      badgeClass: "border-red-200 bg-red-50 text-red-700",
    };
  }
  if (status === "BOOKING_NOT_PENDING") {
    return {
      label: "Đơn đã đóng / Hết hạn",
      dotClass: "bg-amber-600",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  return {
    label: status || "Không rõ",
    dotClass: "bg-ink-muted",
    badgeClass: "border-light-green bg-page text-ink-muted",
  };
}

function formatReceivedAt(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

// ===== 2. BẢNG ĐỐI SOÁT GIAO DỊCH VIETQR =====
export default function TransactionTable({ transactions }) {
  return (
    <DashboardTable
      columns={TRANSACTION_COLUMNS}
      isEmpty={transactions.length === 0}
      emptyIcon={ReceiptText}
      emptyTitle="Không có giao dịch nào khớp bộ lọc"
      emptyDescription="Thử đổi trạng thái đối soát hoặc xóa từ khóa tìm kiếm để xem thêm biên lai."
      minWidthClass="min-w-[920px]"
    >
      {transactions.map((tx) => {
        const txMeta = getTransactionStatusMeta(tx.status, tx.isOverpaid);
        const bookingMeta = tx.bookingStatus ? getBookingStatusMeta(tx.bookingStatus) : null;
        const isErrorRow = tx.status !== "CONFIRMED";
        const overpaidDiff =
          tx.isOverpaid && tx.bookingTotalAmount != null
            ? tx.amount - tx.bookingTotalAmount
            : 0;

        return (
          <tr
            key={tx.id}
            className={`transition-colors hover:bg-page/80 ${
              isErrorRow ? "bg-red-50/30" : tx.isOverpaid ? "bg-amber-50/35" : ""
            }`}
          >
            {/* Cột 1: Mã giao dịch ngân hàng & Nội dung CK gốc */}
            <td className="pl-5 pr-4 py-3.5">
              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-wide text-forest tabular-nums">
                  {tx.transactionRef}
                </p>
                <p
                  title={tx.content}
                  className="mt-1 max-w-[420px] truncate text-xs text-ink-muted"
                >
                  {tx.content || "Không có nội dung chuyển khoản"}
                </p>
              </div>
            </td>

            {/* Cột 2: Mã đơn đặt sân & Trạng thái đơn */}
            <td className="px-4 py-3.5 text-center whitespace-nowrap">
              {tx.bookingCode ? (
                <div className="inline-flex flex-col items-center">
                  <p className="text-sm font-semibold tracking-wide text-forest tabular-nums">
                    {tx.bookingCode}
                  </p>
                  {bookingMeta && (
                    <span
                      className={`mt-1 inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${bookingMeta.badgeClass}`}
                    >
                      {bookingMeta.label}
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-xs italic text-ink-muted">Không khớp mã đơn</span>
              )}
            </td>

            {/* Cột 3: Số tiền thực nhận & Đối chiếu tổng tiền đơn */}
            <td className="px-4 py-3.5 text-right whitespace-nowrap">
              <p className="font-semibold text-forest tabular-nums">
                {formatCurrencyVnd(tx.amount)}
              </p>

              {overpaidDiff > 0 ? (
                <p className="mt-0.5 inline-flex items-center justify-end gap-1 text-[11px] font-semibold text-amber-700 tabular-nums">
                  <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
                  <span>Dư {formatCurrencyVnd(overpaidDiff)}</span>
                </p>
              ) : (
                tx.bookingTotalAmount != null && (
                  <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                    Đơn: {formatCurrencyVnd(tx.bookingTotalAmount)}
                  </p>
                )
              )}
            </td>

            {/* Cột 4: Kết quả đối soát Webhook */}
            <td className="px-4 py-3.5 text-center whitespace-nowrap">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${txMeta.badgeClass}`}
              >
                <span
                  className={`size-1.5 rounded-full ${txMeta.dotClass}`}
                  aria-hidden="true"
                />
                <span>{txMeta.label}</span>
              </span>
            </td>

            {/* Cột 5: Thời điểm nhận Webhook */}
            <td className="w-px pl-4 pr-5 py-3.5 text-right text-xs text-ink-muted tabular-nums whitespace-nowrap">
              {formatReceivedAt(tx.receivedAt)}
            </td>
          </tr>
        );
      })}
    </DashboardTable>
  );
}