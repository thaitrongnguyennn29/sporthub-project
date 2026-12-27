import {
  MIN_CANCEL_HOURS_BEFORE_START,
  isAtLeastHoursBeforeSlot,
  isUpcomingSlot,
} from "./datetime-utils";

// ===== 1. NHÃN & TONE MÀU TRẠNG THÁI VÒNG ĐỜI ĐƠN ĐẶT SÂN =====
export function getBookingStatusMeta(status) {
  if (status === "PENDING") return { label: "Chờ thanh toán", tone: "warning" };
  if (status === "CONFIRMED") return { label: "Đã xác nhận", tone: "success" };
  if (status === "CANCELLED") return { label: "Đã hủy", tone: "danger" };
  return { label: "Hết hạn giữ chỗ", tone: "neutral" };
}

// ===== 2. NHÃN & TONE MÀU TRẠNG THÁI THANH TOÁN =====
export function getPaymentStatusMeta(paymentStatus, paymentMethod) {
  if (paymentStatus === "PAID") {
    return { label: "Đã thanh toán toàn bộ", tone: "success" };
  }
  if (paymentStatus === "PARTIALLY_PAID") {
    return { label: "Đã thanh toán cọc", tone: "gold" };
  }
  if (paymentMethod === "PAY_LATER") {
    return { label: "Thanh toán tại sân", tone: "neutral" };
  }
  return { label: "Chưa thanh toán", tone: "neutral" };
}

// ===== 3. TRẠNG THÁI HỦY ĐƠN CỦA NGƯỜI CHƠI CHO ĐƠN ĐÃ XÁC NHẬN =====
export function getPlayerCancelState(booking) {
  if (!booking || booking.status !== "CONFIRMED") {
    return { mode: "NONE", reason: "" };
  }
  if (!isUpcomingSlot(booking.bookingDate, booking.startTime)) {
    return { mode: "NONE", reason: "" };
  }

  const isUnpaidPayLater =
    booking.paymentMethod === "PAY_LATER" &&
    booking.paymentStatus === "UNPAID" &&
    (booking.paidAmount || 0) === 0;

  if (!isUnpaidPayLater) {
    return {
      mode: "CONTACT_OWNER",
      reason: "Đơn đã phát sinh cọc hoặc thanh toán trực tuyến. Vui lòng liên hệ chủ sân nếu cần hỗ trợ.",
    };
  }

  if (
    isAtLeastHoursBeforeSlot(
      booking.bookingDate,
      booking.startTime,
      MIN_CANCEL_HOURS_BEFORE_START
    )
  ) {
    return {
      mode: "CAN_CANCEL",
      reason: `Hỗ trợ hủy đơn trả sau trước giờ đá tối thiểu ${MIN_CANCEL_HOURS_BEFORE_START} giờ.`,
    };
  }

  return {
    mode: "CONTACT_OWNER",
    reason: `Chỉ hỗ trợ hủy đơn trước giờ đá tối thiểu ${MIN_CANCEL_HOURS_BEFORE_START} giờ. Vui lòng liên hệ trực tiếp chủ sân.`,
  };
}

// ===== 4. NHÃN TRẠNG THÁI & CHÊNH LỆCH ĐỐI SOÁT GIAO DỊCH VIETQR (ADMIN) =====
export function getTransactionStatusMeta(status, isOverpaid) {
  if (status === "CONFIRMED" && isOverpaid) {
    return { label: "Chuyển dư tiền", tone: "warning" };
  }
  if (status === "CONFIRMED") {
    return { label: "Hợp lệ", tone: "success" };
  }
  if (status === "INSUFFICIENT_AMOUNT") {
    return { label: "Chuyển thiếu tiền", tone: "danger" };
  }
  if (status === "BOOKING_NOT_FOUND") {
    return { label: "Sai mã đơn", tone: "danger" };
  }
  if (status === "BOOKING_NOT_PENDING") {
    return { label: "Đơn đã đóng / Hết hạn", tone: "warning" };
  }
  return { label: status || "Không rõ", tone: "neutral" };
}

export function getTransactionAmounts(tx) {
  if (!tx) return { overpaidDiff: 0, shortfallDiff: 0 };
  const overpaidDiff =
    tx.isOverpaid && tx.bookingTotalAmount != null ? tx.amount - tx.bookingTotalAmount : 0;
  const shortfallDiff =
    tx.status === "INSUFFICIENT_AMOUNT" && tx.bookingDepositAmount != null
      ? Math.max(0, tx.bookingDepositAmount - tx.amount)
      : 0;
  return { overpaidDiff, shortfallDiff };
}