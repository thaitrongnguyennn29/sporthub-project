import apiClient from "./api-client";

// ===== 1. CẬP NHẬT HỒ SƠ CÁ NHÂN (PUT /api/users/me) =====
export function updateMyProfile(payload) {
  return apiClient.put("/users/me", payload);
}

// ===== 2. ĐỔI MẬT KHẨU (PUT /api/users/me/password) =====
export function changeMyPassword(payload) {
  return apiClient.put("/users/me/password", payload);
}