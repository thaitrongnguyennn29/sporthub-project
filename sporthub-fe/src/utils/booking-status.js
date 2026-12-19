// ===== 1. NHÃN & MÀU TRẠNG THÁI VÒNG ĐỜI ĐƠN ĐẶT SÂN =====
export function getBookingStatusMeta(status) {
  if (status === "PENDING") {
    return {
      label: "Chờ thanh toán",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  if (status === "CONFIRMED") {
    return {
      label: "Đã xác nhận",
      badgeClass: "border-emerald/25 bg-pale-green text-emerald",
    };
  }
  if (status === "CANCELLED") {
    return {
      label: "Đã hủy",
      badgeClass: "border-red-200 bg-red-50 text-red-700",
    };
  }
  return {
    label: "Hết hạn giữ chỗ",
    badgeClass: "border-light-green bg-pale-green text-ink-muted",
  };
}

// ===== 2. NHÃN & MÀU TRẠNG THÁI THANH TOÁN =====
export function getPaymentStatusMeta(paymentStatus, paymentMethod) {
  if (paymentStatus === "PAID") {
    return {
      label: "Đã thanh toán toàn bộ",
      badgeClass: "border-emerald/25 bg-pale-green text-emerald",
    };
  }
  if (paymentStatus === "PARTIALLY_PAID") {
    return {
      label: "Đã thanh toán cọc",
      badgeClass: "border-champagne bg-[#FEF9EC] text-[#9A7414]",
    };
  }
  if (paymentMethod === "PAY_LATER") {
    return {
      label: "Thanh toán tại sân",
      badgeClass: "border-slate-200 bg-slate-100 text-slate-600",
    };
  }
  return {
    label: "Chưa thanh toán",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-600",
  };
}