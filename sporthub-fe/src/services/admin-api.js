import apiClient from "./api-client";

// ===== 1. HÀM PHỤ GHÉP QUERY PARAMS (BỎ QUA GIÁ TRỊ RỖNG) =====
function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : "";
}

// ===== 2. CÁC API KHU VỰC QUẢN TRỊ VIÊN (/api/admin/**) =====
export function getAdminOverview() {
  return apiClient.get("/admin/overview");
}

export function getAdminUsers({ role, status, q } = {}) {
  return apiClient.get(`/admin/users${buildQuery({ role, status, q })}`);
}

export function updateAdminUserStatus(userId, status) {
  return apiClient.put(`/admin/users/${userId}/status`, { status });
}

export function getAdminFields({ active, q } = {}) {
  return apiClient.get(`/admin/fields${buildQuery({ active, q })}`);
}

export function updateAdminFieldActive(fieldId, isActive) {
  return apiClient.put(`/admin/fields/${fieldId}/active`, { isActive });
}

export function getAdminTransactions({ status, q } = {}) {
  return apiClient.get(`/admin/transactions${buildQuery({ status, q })}`);
}