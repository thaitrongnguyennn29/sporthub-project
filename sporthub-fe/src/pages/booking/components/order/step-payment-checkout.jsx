import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Clock,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { formatCurrencyVnd } from "../../../../utils/format-utils";
import { confirmBooking, getBookingDetail } from "../../../../services/booking-api";
import Button from "../../../../components/ui/button";
import QrPaymentBox from "./qr-payment-box";
import PaymentOrderDetails from "./payment-order-details";
import CancelPaymentModal from "./cancel-payment-modal";

// ===== 1. ĐỊNH DẠNG ĐỒNG HỒ MM:SS =====
function formatCountdown(totalSeconds) {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, "0");
  const seconds = String(safeSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

// ===== 2. TẠO DANH SÁCH PHƯƠNG THỨC THANH TOÁN (GIỜ VÀNG ẨN TRẢ SAU) =====
function buildPaymentOptions(allowPayLater, depositPercent, bookingOrder) {
  const options = [];

  if (allowPayLater) {
    options.push({
      id: "PAY_LATER",
      title: "Thanh toán khi đá xong",
      description: "Không cần cọc trước, thanh toán trực tiếp tại sân.",
      amount: 0,
      amountLabel: "",
    });
  }

  options.push(
    {
      id: "QR_DEPOSIT",
      title: `Thanh toán cọc ${depositPercent}% qua QR`,
      description: "Chuyển khoản nhanh qua VietQR / MoMo; phần còn lại thanh toán tại sân.",
      amount: bookingOrder.depositAmount,
      amountLabel: formatCurrencyVnd(bookingOrder.depositAmount),
    },
    {
      id: "QR_FULL",
      title: "Thanh toán toàn bộ qua QR",
      description: "Thanh toán 100% trước để nhận sân nhanh.",
      amount: bookingOrder.totalAmount,
      amountLabel: formatCurrencyVnd(bookingOrder.totalAmount),
    }
  );

  return options;
}

// ===== 3. BƯỚC 4: THANH TOÁN & GIỮ CHỖ 3 PHÚT =====
export default function StepPaymentCheckout({
  field,
  selectedDate,
  selectedBooking,
  contactInfo,
  bookingOrder,
  onCancelHold,
  onCompletePayment,
}) {
  const allowPayLater = Boolean(bookingOrder.allowPayLater);
  const depositPercent = bookingOrder.depositPercent ?? 30;
  const expiresAtMs = bookingOrder.expiresAt ? new Date(bookingOrder.expiresAt).getTime() : 0;

  const [selectedMethod, setSelectedMethod] = useState(() =>
    allowPayLater ? "PAY_LATER" : "QR_DEPOSIT"
  );
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000))
  );
  const [isVerifying, setIsVerifying] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  const isExpired = secondsLeft <= 0;
  const isUrgent = secondsLeft > 0 && secondsLeft <= 30;

  useEffect(() => {
    if (isExpired) return;
    const timer = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAtMs, isExpired]);

  const paymentOptions = buildPaymentOptions(allowPayLater, depositPercent, bookingOrder);
  const activeOption =
    paymentOptions.find((item) => item.id === selectedMethod) || paymentOptions[0];
  const isQrMethod = activeOption.id !== "PAY_LATER";

  // Hàm xử lý kết quả trạng thái mới nhất từ DB (trả true nếu đơn đã kết thúc)
  const applyLatestOrderStatus = useCallback(
    (latest) => {
      if (latest.status === "CONFIRMED") {
        onCompletePayment(latest);
        return true;
      }
      if (latest.status === "EXPIRED") {
        setSecondsLeft(0);
        return true;
      }
      return false;
    },
    [onCompletePayment]
  );

  // Tự động hỏi BE mỗi 3 giây khi đang chọn QR
  useEffect(() => {
    if (isExpired || !isQrMethod) return;
    let isCancelled = false;

    const pollTimer = setInterval(async () => {
      try {
        const latest = await getBookingDetail(bookingOrder.bookingCode);
        if (!isCancelled) applyLatestOrderStatus(latest);
      } catch {
        // Bỏ qua lỗi mạng tạm thời, nhịp 3 giây sau tự kiểm tra lại
      }
    }, 3000);

    return () => {
      isCancelled = true;
      clearInterval(pollTimer);
    };
  }, [bookingOrder.bookingCode, isExpired, isQrMethod, applyLatestOrderStatus]);

  const handleSelectMethod = (methodId) => {
    setSelectedMethod(methodId);
    setVerifyError("");
  };

  // Nút góc phải: PAY_LATER gọi POST /confirm; QR kiểm tra ngay DB -> chưa nhận tiền thì báo vàng
  const handleConfirmPayment = async () => {
    if (isExpired || isVerifying) return;
    setVerifyError("");
    setIsVerifying(true);
    try {
      if (!isQrMethod) {
        const confirmedOrder = await confirmBooking(bookingOrder.bookingCode, "PAY_LATER");
        onCompletePayment(confirmedOrder);
        return;
      }

      const latest = await getBookingDetail(bookingOrder.bookingCode);
      const isFinished = applyLatestOrderStatus(latest);
      if (!isFinished) {
        setVerifyError(
          `Hệ thống chưa ghi nhận giao dịch thanh toán cho đơn ${bookingOrder.bookingCode}. ` +
            "Nếu bạn vừa chuyển khoản, vui lòng kiểm tra đúng số tiền, nội dung chuyển khoản hoặc đợi vài giây rồi thử lại."
        );
      }
    } catch (err) {
      if (err.status === 409 && err.message?.includes("quá hạn")) {
        setSecondsLeft(0);
      } else {
        setVerifyError(err.message || "Không thể kiểm tra thanh toán. Vui lòng thử lại.");
      }
    } finally {
      setIsVerifying(false);
    }
  };

  // Bấm "Xác nhận hủy" trong hộp thoại -> gọi cancelBooking ở trang cha
  const handleConfirmCancel = async () => {
    if (isCancelling) return;
    setIsCancelling(true);
    try {
      await onCancelHold();
    } finally {
      setIsCancelling(false);
    }
  };

  // Hết 3 phút giữ chỗ -> hiển thị màn báo hết hạn
  if (isExpired) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-6 sm:p-8 text-center shadow-[0_2px_8px_rgba(24,56,45,0.04)]">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-red-200 bg-red-50 text-red-600">
          <AlertCircle size={26} />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-bold uppercase tracking-wide text-forest">
          Thanh toán không thành công
        </h1>
        <p className="mx-auto mt-2 max-w-md font-body text-sm text-ink-muted">
          Đơn <strong className="text-forest">{bookingOrder.bookingCode}</strong> đã quá hạn thời
          gian thanh toán, vui lòng đặt lại sân và thanh toán.
        </p>
        <Button onClick={onCancelHold} className="mt-6">
          <RotateCcw size={15} className="text-champagne" />
          <span>Chọn lại sân</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-light-green bg-white shadow-[0_2px_8px_rgba(24,56,45,0.04)]">
      {/* 3.1. Tiêu đề + đồng hồ đếm ngược 03:00 */}
      <div className="flex flex-col gap-3 border-b border-light-green/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h1 className="font-heading text-2xl font-bold uppercase tracking-wide text-forest">
            Chọn phương thức thanh toán
          </h1>
          <p className="mt-0.5 font-body text-sm text-ink-muted">
            Mã đơn: <strong className="text-forest">{bookingOrder.bookingCode}</strong>
          </p>
        </div>

        <div className="flex w-full flex-row items-center justify-between gap-2 sm:w-auto sm:flex-col sm:items-end sm:gap-1.5">
          <div
            aria-live="polite"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 ${
              isUrgent
                ? "border-red-200 bg-red-50 text-red-600"
                : "border-emerald/25 bg-pale-green text-forest"
            }`}
          >
            <Clock size={14} className={isUrgent ? "text-red-500" : "text-emerald"} />
            <span className="font-body text-xs font-medium">
              Thời gian thanh toán còn lại{" "}
              <strong className="font-bold tabular-nums">
                {formatCountdown(secondsLeft)}
              </strong>
            </span>
          </div>

          <button
            type="button"
            aria-expanded={isDetailOpen}
            onClick={() => setIsDetailOpen((prev) => !prev)}
            className="group inline-flex shrink-0 items-center gap-1 whitespace-nowrap py-1 sm:py-0 font-body text-xs font-bold text-emerald transition-colors hover:text-forest cursor-pointer"
          >
            <span className="group-hover:underline underline-offset-2">
              {isDetailOpen ? "Ẩn chi tiết" : "Chi tiết"}
            </span>
            <ChevronDown
              size={14}
              className={`transition-transform duration-200 ${isDetailOpen ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* 3.2. Khung xổ xuống xem nhanh chi tiết đơn */}
      {isDetailOpen && (
        <PaymentOrderDetails
          field={field}
          selectedDate={selectedDate}
          selectedBooking={selectedBooking}
          contactInfo={contactInfo}
          totalAmount={bookingOrder.totalAmount}
        />
      )}

      {/* 3.3. Danh sách radio phương thức thanh toán + mã QR */}
      <div className="space-y-4 p-5 sm:p-6">
        <div role="radiogroup" aria-label="Phương thức thanh toán" className="space-y-3">
          {paymentOptions.map((option) => {
            const isSelected = option.id === activeOption.id;

            return (
              <label
                key={option.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition-all cursor-pointer ${
                  isSelected
                    ? "border-emerald bg-pale-green/45 ring-1 ring-emerald/25"
                    : "border-light-green bg-white hover:border-soft-green"
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.id}
                    checked={isSelected}
                    onChange={() => handleSelectMethod(option.id)}
                    className="size-4 shrink-0 accent-emerald cursor-pointer"
                  />
                  <div>
                    <span className="block font-body text-sm font-bold text-forest">
                      {option.title}
                    </span>
                    <span className="mt-0.5 block font-body text-xs text-ink-muted">
                      {option.description}
                    </span>
                  </div>
                </div>

                {option.amountLabel && (
                  <span className="shrink-0 font-heading text-lg font-bold text-emerald whitespace-nowrap">
                    {option.amountLabel}
                  </span>
                )}
              </label>
            );
          })}
        </div>

        {isQrMethod && (
          <QrPaymentBox
            bookingCode={bookingOrder.bookingCode}
            amount={activeOption.amount}
          />
        )}

        {verifyError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 font-body text-xs font-semibold text-amber-900"
          >
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
            <span>{verifyError}</span>
          </div>
        )}
      </div>

      {/* 3.4. Thanh nút hành động chính */}
      <div className="flex items-center justify-between gap-2.5 border-t border-light-green/70 bg-page/60 px-5 py-4 sm:px-6">
        <Button
          variant="dangerOutline"
          onClick={() => setIsCancelModalOpen(true)}
          disabled={isVerifying}
          className="shrink-0"
        >
          Hủy thanh toán
        </Button>

        <Button onClick={handleConfirmPayment} disabled={isVerifying} className="flex-1 sm:flex-none">
          {isVerifying ? (
            <>
              <Loader2 size={16} className="animate-spin text-champagne" />
              <span>Đang kiểm tra...</span>
            </>
          ) : (
            <>
              <span>{isQrMethod ? "Đã thanh toán" : "Hoàn tất"}</span>
              <ArrowRight className="h-4 w-4 text-champagne transition-transform group-hover:translate-x-1" />
            </>
          )}
        </Button>
      </div>

      {/* 3.5. Hộp thoại xác nhận hủy */}
      <CancelPaymentModal
        isOpen={isCancelModalOpen}
        bookingCode={bookingOrder.bookingCode}
        isCancelling={isCancelling}
        onClose={() => {
          if (!isCancelling) setIsCancelModalOpen(false);
        }}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}