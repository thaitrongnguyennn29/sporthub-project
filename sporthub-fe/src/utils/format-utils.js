// ===== ĐỊNH DẠNG SỐ & TIỀN TỆ VND DÙNG CHUNG TOÀN ỨNG DỤNG =====
export function formatNumberVi(value) {
  return Number(value || 0).toLocaleString("vi-VN");
}

export function formatCurrencyVnd(amount) {
  return `${formatNumberVi(amount)}đ`;
}

export function formatShortPrice(amount) {
  return `${Math.round(Number(amount || 0) / 1000)}k`;
}