import apiClient from "./api-client";

// ===== 1. LẤY 30 THÔNG BÁO MỚI NHẤT & SỐ CHƯA ĐỌC =====
export function getNotifications() {
  return apiClient.get("/notifications");
}

// ===== 2. ĐẾM NHANH SỐ THÔNG BÁO CHƯA ĐỌC (POLLING CHUÔNG) =====
export function getUnreadNotificationCount() {
  return apiClient.get("/notifications/unread-count");
}

// ===== 3. ĐÁNH DẤU 1 THÔNG BÁO ĐÃ ĐỌC =====
export function markNotificationRead(notificationId) {
  return apiClient.put(`/notifications/${notificationId}/read`);
}

// ===== 4. ĐÁNH DẤU TẤT CẢ THÔNG BÁO ĐÃ ĐỌC =====
export function markAllNotificationsRead() {
  return apiClient.put("/notifications/read-all");
}