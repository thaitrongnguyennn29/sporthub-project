import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import Button from "../../../../components/ui/button";

// ===== HỘP THOẠI XÁC NHẬN HỦY THANH TOÁN (BƯỚC 4) =====
export default function CancelPaymentModal({
  isOpen,
  bookingCode,
  isCancelling = false,
  onClose,
  onConfirm,
}) {
  // Nhấn phím Escape để đóng hộp thoại
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-payment-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-emerald/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-light-green bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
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
    </div>
  );
}