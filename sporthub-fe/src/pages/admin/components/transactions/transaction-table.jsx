import { AlertTriangle, Eye, ReceiptText } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import DashboardTable from "../../../../components/ui/dashboard-table";
import {
  getBookingStatusMeta,
  getTransactionAmounts,
  getTransactionStatusMeta,
} from "../../../../utils/booking-status";
import { formatDateTimeVi } from "../../../../utils/datetime-utils";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

// ===== 1. CẤU HÌNH CỘT & NHÃN TRẠNG THÁI ĐỐI SOÁT =====
const TRANSACTION_COLUMNS = [
  { label: "Giao dịch & Nội dung CK", className: "w-[23%] pl-5 pr-4 py-3.5" },
  { label: "Đơn & Người đặt", className: "w-[21%] px-4 py-3.5 whitespace-nowrap" },
  { label: "Số tiền nhận", className: "w-[16%] px-4 py-3.5 text-right whitespace-nowrap" },
  { label: "Kết quả đối soát", className: "w-[16%] px-4 py-3.5 text-center whitespace-nowrap" },
  { label: "Thời gian nhận", className: "w-[14%] px-4 py-3.5 text-right whitespace-nowrap" },
  { label: "Thao tác", className: "w-[10%] pl-3 pr-3.5 py-3.5 text-right whitespace-nowrap" },
];

// ===== 2. BẢNG ĐỐI SOÁT GIAO DỊCH VIETQR =====
export default function TransactionTable({ transactions, onSelectTransaction }) {
  return (
    <DashboardTable
      columns={TRANSACTION_COLUMNS}
      isEmpty={transactions.length === 0}
      emptyIcon={ReceiptText}
      emptyTitle="Không có giao dịch nào khớp bộ lọc"
      emptyDescription="Thử đổi trạng thái đối soát hoặc xóa từ khóa tìm kiếm để xem thêm biên lai."
      minWidthClass="min-w-[1020px]"
    >
      {transactions.map((tx) => {
        const txMeta = getTransactionStatusMeta(tx.status, tx.isOverpaid);
        const bookingMeta = tx.bookingStatus ? getBookingStatusMeta(tx.bookingStatus) : null;
        const isErrorRow = tx.status !== "CONFIRMED";
        const { overpaidDiff, shortfallDiff } = getTransactionAmounts(tx);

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
                  className="mt-1 max-w-[300px] truncate text-xs text-ink-muted"
                >
                  {tx.content || "Không có nội dung chuyển khoản"}
                </p>
              </div>
            </td>

            {/* Cột 2: Mã đơn đặt sân & Người đặt */}
            <td className="px-4 py-3.5">
              {tx.bookingCode ? (
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-semibold tracking-wide text-forest tabular-nums">
                      {tx.bookingCode}
                    </p>
                    {bookingMeta && (
                      <Badge tone={bookingMeta.tone} shape="rounded" size="xs">
                        {bookingMeta.label}
                      </Badge>
                    )}
                  </div>
                  {(tx.customerName || tx.customerPhone) && (
                    <p className="mt-1 truncate text-xs text-ink-muted tabular-nums">
                      {[tx.customerName, tx.customerPhone].filter(Boolean).join(" — ")}
                    </p>
                  )}
                </div>
              ) : (
                <span className="text-xs italic text-ink-muted">Không khớp mã đơn</span>
              )}
            </td>

            {/* Cột 3: Số tiền thực nhận & Đối chiếu cọc / tổng tiền đơn */}
            <td className="px-4 py-3.5 text-right whitespace-nowrap">
              <p className="font-semibold text-forest tabular-nums">
                {formatCurrencyVnd(tx.amount)}
              </p>

              {overpaidDiff > 0 ? (
                <p className="mt-0.5 inline-flex items-center justify-end gap-1 text-[11px] font-semibold text-amber-700 tabular-nums">
                  <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
                  <span>Dư +{formatCurrencyVnd(overpaidDiff)}</span>
                </p>
              ) : shortfallDiff > 0 ? (
                <p className="mt-0.5 inline-flex items-center justify-end gap-1 text-[11px] font-semibold text-red-600 tabular-nums">
                  <AlertTriangle className="size-3 shrink-0" aria-hidden="true" />
                  <span>Thiếu {formatCurrencyVnd(shortfallDiff)}</span>
                </p>
              ) : (
                tx.bookingTotalAmount != null && (
                  <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                    Đơn: {formatCurrencyVnd(tx.bookingTotalAmount)}
                  </p>
                )
              )}
            </td>

            {/* Cột 4: Kết quả đối soát */}
            <td className="px-4 py-3.5 text-center whitespace-nowrap">
              <Badge tone={txMeta.tone} dot>
                {txMeta.label}
              </Badge>
            </td>

            {/* Cột 5: Thời điểm nhận */}
            <td className="px-4 py-3.5 text-right text-xs text-ink-muted tabular-nums whitespace-nowrap">
              {formatDateTimeVi(tx.receivedAt, { withSeconds: true })}
            </td>

            {/* Cột 6: Nút xem chi tiết */}
            <td className="pl-3 pr-3.5 py-3.5 text-right whitespace-nowrap">
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => onSelectTransaction?.(tx)}
                  className="text-forest"
                >
                  <Eye className="size-3.5 text-emerald" aria-hidden="true" />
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