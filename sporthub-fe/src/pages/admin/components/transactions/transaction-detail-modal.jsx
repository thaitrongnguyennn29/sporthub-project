import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, Phone } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import InfoRow from "../../../../components/ui/info-row";
import Modal from "../../../../components/ui/modal";
import {
  getBookingStatusMeta,
  getTransactionAmounts,
  getTransactionStatusMeta,
} from "../../../../utils/booking-status";
import { formatDateTimeVi, formatWeekdayAndDate } from "../../../../utils/datetime-utils";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

// ===== 1. TÍNH CHÊNH LỆCH & GỢI Ý XỬ LÝ THEO TRẠNG THÁI GIAO DỊCH =====
function getReconciliationState(tx) {
  if (!tx) return null;

  const { overpaidDiff, shortfallDiff } = getTransactionAmounts(tx);

  if (tx.status === "CONFIRMED" && overpaidDiff > 0) {
    return {
      diffLabel: `Dư +${formatCurrencyVnd(overpaidDiff)}`,
      diffClass: "text-amber-700",
      guideClass: "border-amber-200 bg-amber-50 text-amber-900",
      guideText: `Đơn đã xác nhận nhưng khách chuyển dư ${formatCurrencyVnd(overpaidDiff)} so với tổng tiền sân. Liên hệ khách để hoàn phần dư hoặc đối trừ tại sân.`,
    };
  }
  if (tx.status === "INSUFFICIENT_AMOUNT") {
    const isAlreadyConfirmed = tx.bookingStatus === "CONFIRMED";
    return {
      diffLabel: shortfallDiff > 0 ? `Thiếu ${formatCurrencyVnd(shortfallDiff)}` : "Thiếu cọc",
      diffClass: "text-red-600",
      guideClass: isAlreadyConfirmed
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-red-200 bg-red-50 text-red-900",
      guideText: isAlreadyConfirmed
        ? `Giao dịch này chuyển thiếu mức cọc nhưng đơn ${tx.bookingCode} hiện đã được xác nhận (có thể khách đã chuyển bổ sung ở giao dịch khác). Kiểm tra lại tổng tiền nhận của đơn để xử lý phần dư/thiếu.`
        : "Số tiền nhận thấp hơn mức cọc yêu cầu nên đơn chưa tự chốt. Liên hệ khách để hoàn tiền hoặc hướng dẫn đặt lại.",
    };
  }
  if (tx.status === "BOOKING_NOT_PENDING") {
    return {
      diffLabel: "Đơn đã đóng",
      diffClass: "text-amber-700",
      guideClass: "border-amber-200 bg-amber-50 text-amber-900",
      guideText:
        "Khách chuyển khoản sau khi đơn đã hết hạn giữ chỗ 3 phút hoặc đã bị hủy. Kiểm tra lịch sân và liên hệ khách để đặt lại ca hoặc hoàn tiền.",
    };
  }
  if (tx.status === "BOOKING_NOT_FOUND") {
    return {
      diffLabel: "Sai mã đơn",
      diffClass: "text-red-600",
      guideClass: "border-red-200 bg-red-50 text-red-900",
      guideText: `Không khớp mã đơn nào trên hệ thống. Dùng mã GD ngân hàng ${tx.transactionRef} tra sao kê tài khoản nhận để xác định người chuyển và hoàn tiền thủ công.`,
    };
  }
  return { diffLabel: "Khớp đủ", diffClass: "text-emerald", guideClass: "", guideText: "" };
}

// ===== 2. MODAL CHI TIẾT ĐỐI SOÁT GIAO DỊCH QR =====
export default function TransactionDetailModal({ isOpen, transaction, onClose, onAfterClose }) {
  const [isCopiedRef, setIsCopiedRef] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  const txMeta = transaction
    ? getTransactionStatusMeta(transaction.status, transaction.isOverpaid)
    : null;
  const bookingMeta = transaction?.bookingStatus
    ? getBookingStatusMeta(transaction.bookingStatus)
    : null;
  const recon = getReconciliationState(transaction);
  const telHref = transaction?.customerPhone
    ? `tel:${transaction.customerPhone.replace(/[^\d+]/g, "")}`
    : "";

  const handleCopyRef = async () => {
    if (!transaction?.transactionRef) return;
    try {
      await navigator.clipboard.writeText(transaction.transactionRef);
    } catch {
      // Bỏ qua nếu trình duyệt chặn quyền clipboard
    }
    clearTimeout(copyTimerRef.current);
    setIsCopiedRef(true);
    copyTimerRef.current = setTimeout(() => setIsCopiedRef(false), 1500);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onAfterClose={() => {
        clearTimeout(copyTimerRef.current);
        setIsCopiedRef(false);
        onAfterClose?.();
      }}
      labelledBy="tx-detail-modal-title"
      title="Chi tiết giao dịch QR"
      headerExtra={txMeta && <Badge tone={txMeta.tone} dot size="xs">{txMeta.label}</Badge>}
      maxWidth="max-w-lg"
    >
      {transaction && recon && (
        <div className="space-y-3.5 px-5 py-4 sm:px-6">
          {/* 1. Mã GD ngân hàng, thời điểm nhận & nội dung CK gốc */}
          <div className="space-y-3 rounded-xl border border-light-green bg-page/75 p-3.5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <p className="font-body text-[11px] font-medium text-ink-muted">
                  Mã giao dịch ngân hàng
                </p>
                <div className="mt-1 flex items-center justify-between gap-2 sm:justify-start">
                  <p className="truncate font-heading text-lg font-bold leading-none tracking-wide text-forest tabular-nums">
                    {transaction.transactionRef}
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyRef}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-light-green bg-white px-2 py-1 font-body text-[11px] font-semibold text-ink-muted hover:border-emerald hover:text-forest cursor-pointer"
                  >
                    {isCopiedRef ? <Check className="size-3 text-emerald" /> : <Copy className="size-3" />}
                    <span className={isCopiedRef ? "text-emerald" : ""}>
                      {isCopiedRef ? "Đã chép" : "Sao chép"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 border-t border-light-green/60 pt-2 sm:block sm:shrink-0 sm:border-t-0 sm:pt-0 sm:text-right">
                <p className="font-body text-[11px] font-medium text-ink-muted">Thời điểm nhận</p>
                <p className="font-body text-xs font-semibold leading-5 text-forest tabular-nums sm:mt-0.5">
                  {formatDateTimeVi(transaction.receivedAt, { withSeconds: true })}
                </p>
              </div>
            </div>

            <div className="border-t border-light-green/60 pt-2.5 sm:border-t-0 sm:pt-0">
              <p className="font-body text-[11px] font-medium text-ink-muted">
                Nội dung chuyển khoản
              </p>
              <p className="mt-1 break-words rounded-lg border border-light-green/70 bg-white px-3 py-1.5 font-body text-xs leading-relaxed text-ink">
                {transaction.content || "Không có nội dung chuyển khoản"}
              </p>
            </div>
          </div>

          {/* 2. Đối chiếu tài chính 3 cột */}
          <div className="grid grid-cols-3 divide-x divide-light-green/70 rounded-xl border border-light-green/80 bg-page/55 py-3 text-center tabular-nums">
            <div className="px-2">
              <p className="font-body text-[11px] text-ink-muted">Thực nhận</p>
              <p className="mt-1 font-body text-sm font-bold text-forest">
                {formatCurrencyVnd(transaction.amount)}
              </p>
            </div>
            <div className="px-2">
              <p className="font-body text-[11px] text-ink-muted">Yêu cầu cọc</p>
              <p className="mt-1 font-body text-sm font-bold text-forest">
                {transaction.bookingTotalAmount != null
                  ? formatCurrencyVnd(transaction.bookingDepositAmount || 0)
                  : "—"}
              </p>
              {transaction.bookingTotalAmount != null && (
                <p className="mt-0.5 font-body text-[11px] text-ink-muted">
                  Tổng: {formatCurrencyVnd(transaction.bookingTotalAmount)}
                </p>
              )}
            </div>
            <div className="px-2">
              <p className="font-body text-[11px] text-ink-muted">Chênh lệch</p>
              <p className={`mt-1 font-body text-sm font-bold ${recon.diffClass}`}>
                {recon.diffLabel}
              </p>
            </div>
          </div>

          {/* 3. Thông tin đơn & người đặt (tái sử dụng InfoRow dùng chung) */}
          {transaction.bookingId != null && (
            <div className="divide-y divide-light-green/60 rounded-xl border border-light-green/80 bg-white px-4">
              <InfoRow
                label="Đơn đặt sân"
                value={
                  <span className="inline-flex flex-wrap items-center justify-end gap-2">
                    <span className="tabular-nums">{transaction.bookingCode}</span>
                    {bookingMeta && <Badge tone={bookingMeta.tone} shape="rounded" size="xs">{bookingMeta.label}</Badge>}
                  </span>
                }
              />
              {transaction.fieldName && (
                <InfoRow
                  label="Sân bóng"
                  value={`${transaction.fieldName}${transaction.subFieldName ? ` (${transaction.subFieldName})` : ""}`}
                />
              )}
              {transaction.bookingDate && (
                <InfoRow
                  label="Lịch thi đấu"
                  value={
                    <span className="inline-flex flex-wrap items-center justify-end gap-x-2 tabular-nums">
                      <span>{formatWeekdayAndDate(transaction.bookingDate)}</span>
                      {transaction.startTime && (
                        <>
                          <span aria-hidden="true" className="size-1 rounded-full bg-emerald/60" />
                          <span>{transaction.startTime} – {transaction.endTime}</span>
                        </>
                      )}
                    </span>
                  }
                />
              )}
              <InfoRow
                label="Người đặt"
                value={
                  <span className="inline-flex flex-wrap items-center justify-end gap-x-2">
                    <span>{transaction.customerName || "Không rõ"}</span>
                    {telHref && (
                      <>
                        <span aria-hidden="true" className="size-1 rounded-full bg-emerald/60" />
                        <a href={telHref} className="text-emerald hover:underline tabular-nums">
                          {transaction.customerPhone}
                        </a>
                      </>
                    )}
                  </span>
                }
              />
              {transaction.customerEmail && (
                <InfoRow label="Email" value={transaction.customerEmail} valueClassName="font-normal text-ink-muted" />
              )}
            </div>
          )}

          {/* 4. Hướng dẫn xử lý khi có bất thường */}
          {recon.guideText && (
            <div className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 font-body text-xs leading-relaxed ${recon.guideClass}`}>
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{recon.guideText}</span>
            </div>
          )}

          {/* 5. Thanh nút đáy */}
          <div className="flex items-center justify-between gap-2 border-t border-light-green/70 pt-3.5">
            <div>
              {telHref && (
                <Button variant="secondary" size="sm" href={telHref} className="text-forest">
                  <Phone className="size-3.5 text-emerald" aria-hidden="true" />
                  <span>Gọi khách</span>
                </Button>
              )}
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>Đóng</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}