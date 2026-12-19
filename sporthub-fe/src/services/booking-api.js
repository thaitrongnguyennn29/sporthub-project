import apiClient from "./api-client";

// ===== 1. TẠO ĐƠN TẠM GIỮ CHỖ 3 PHÚT (BƯỚC 3 -> BƯỚC 4) =====
export function createBooking(payload) {
  return apiClient.post("/bookings", payload);
}

// ===== 2. XÁC NHẬN THANH TOÁN / CHỐT ĐƠN (BƯỚC 4 -> BƯỚC 5) =====
export function confirmBooking(bookingCode, paymentMethod) {
  return apiClient.post(`/bookings/${encodeURIComponent(bookingCode)}/confirm`, {
    paymentMethod,
  });
}

// ===== 3. HỦY GIỮ CHỖ ĐỂ NHẢ Ô TRỐNG NGAY (BƯỚC 4) =====
export function cancelBooking(bookingCode) {
  return apiClient.post(`/bookings/${encodeURIComponent(bookingCode)}/cancel`);
}

// ===== 4. LẤY CHI TIẾT ĐƠN ĐẶT SÂN THEO MÃ (TRANG /bookings/:bookingCode) =====
export function getBookingDetail(bookingCode) {
  return apiClient.get(`/bookings/${encodeURIComponent(bookingCode)}`);
}

// ===== 5. LẤY DANH SÁCH LỊCH SỬ ĐẶT SÂN CỦA TÀI KHOẢN ĐANG ĐĂNG NHẬP =====
export function getMyBookings() {
  return apiClient.get("/bookings/me");
}