import apiClient from "./api-client";

// ===== 1. GỬI YÊU CẦU HỖ TRỢ (KHÁCH VÃNG LAI / NGƯỜI CHƠI / CHỦ SÂN) =====
export function createSupportTicket({
  category,
  senderName,
  senderPhone,
  senderEmail,
  subject,
  content,
  newField = null,
}) {
  return apiClient.post("/support", {
    category,
    senderName: senderName?.trim() || "",
    senderPhone: senderPhone?.trim() || "",
    senderEmail: senderEmail?.trim() || null,
    subject: subject?.trim() || null,
    content: content?.trim() || "",
    newField: newField || null,
  });
}

// ===== 2. ADMIN LẤY DANH SÁCH YÊU CẦU HỖ TRỢ =====
export function getAdminSupportTickets({ status = "", category = "", q = "" } = {}) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (category) params.set("category", category);
  if (q.trim()) params.set("q", q.trim());

  const query = params.toString();
  return apiClient.get(query ? `/admin/support?${query}` : "/admin/support");
}

// ===== 3. ADMIN GỬI PHẢN HỒI & ĐÁNH DẤU ĐÃ XỬ LÝ =====
export function replyAdminSupportTicket(ticketId, adminReply) {
  return apiClient.put(`/admin/support/${ticketId}/reply`, {
    adminReply: adminReply?.trim() || "",
  });
}

// ===== 4. ADMIN DUYỆT CẤP SÂN MỚI TỪ PHIẾU YÊU CẦU MỞ THÊM SÂN =====
export function approveAdminSupportNewField(ticketId) {
  return apiClient.post(`/admin/support/${ticketId}/approve-field`);
}