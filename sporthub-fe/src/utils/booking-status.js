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