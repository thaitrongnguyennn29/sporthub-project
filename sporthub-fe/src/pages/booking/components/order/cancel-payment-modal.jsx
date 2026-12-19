import { AlertCircle } from "lucide-react";
import Button from "../../../../components/ui/button";
import Modal from "../../../../components/ui/modal";

// ===== HỘP THOẠI XÁC NHẬN HỦY THANH TOÁN (BƯỚC 4) =====
export default function CancelPaymentModal({
  isOpen,
  bookingCode,
  isCancelling = false,
  onClose,
  onConfirm,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="cancel-payment-title"
      maxWidth="max-w-md"
    >
      <div className="p-6">
        <div className="flex items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600">
            <AlertCircle size={22} />
          </span>
          <div>
            <h2
              id="cancel-payment-title"
              className="font-heading text-xl font-bold uppercase tracking-wide text-forest"
            >
              Xác nhận hủy thanh toán
            </h2>
            <p className="mt-1.5 font-body text-sm leading-relaxed text-ink-muted">
              Đơn <strong className="text-forest">{bookingCode}</strong> sẽ bị hủy. Bạn có chắc
              muốn hủy không?
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={isCancelling}>
            Tiếp tục thanh toán
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={isCancelling}>
            {isCancelling ? "Đang hủy..." : "Xác nhận hủy"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}