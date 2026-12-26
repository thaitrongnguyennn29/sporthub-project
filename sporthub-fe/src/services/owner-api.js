import apiClient from "./api-client";

// ===== 1. HÀM PHỤ GHÉP QUERY PARAMS =====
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

// ===== 2. CƠ SỞ & TỔNG QUAN =====
export function getOwnerFields() {
  return apiClient.get("/owner/fields");
}

export function getOwnerFieldConfig(fieldId) {
  return apiClient.get(`/owner/fields/${fieldId}`);
}

export function createFirstOwnerField(payload) {
  return apiClient.post("/owner/fields", payload);
}

export function updateOwnerField(fieldId, payload) {
  return apiClient.put(`/owner/fields/${fieldId}`, payload);
}

export function requestOwnerFieldApproval(fieldId) {
  return apiClient.post(`/owner/fields/${fieldId}/request-approval`);
}

export function getOwnerOverview(fieldId) {
  return apiClient.get(`/owner/fields/${fieldId}/overview`);
}

// ===== 3. LƯỚI LỊCH & ĐƠN ĐẶT SÂN =====
export function getOwnerSchedule(fieldId, date) {
  return apiClient.get(`/owner/fields/${fieldId}/schedule${buildQuery({ date })}`);
}

export function getOwnerBookings(fieldId, { status, date, q } = {}) {
  return apiClient.get(
    `/owner/fields/${fieldId}/bookings${buildQuery({ status, date, q })}`
  );
}

export function createOwnerManualBooking(fieldId, payload) {
  return apiClient.post(`/owner/fields/${fieldId}/bookings`, payload);
}

export function markOwnerBookingPaid(bookingId) {
  return apiClient.put(`/owner/bookings/${bookingId}/mark-paid`);
}

export function cancelOwnerBooking(bookingId) {
  return apiClient.put(`/owner/bookings/${bookingId}/cancel`);
}

// ===== 4. SÂN CON & BẢNG GIÁ =====
export function createOwnerSubField(fieldId, payload) {
  return apiClient.post(`/owner/fields/${fieldId}/sub-fields`, payload);
}

export function updateOwnerSubField(subFieldId, payload) {
  return apiClient.put(`/owner/sub-fields/${subFieldId}`, payload);
}

export function deleteOwnerSubField(subFieldId) {
  return apiClient.delete(`/owner/sub-fields/${subFieldId}`);
}

export function createOwnerPricingRule(fieldId, payload) {
  return apiClient.post(`/owner/fields/${fieldId}/pricing-rules`, payload);
}

export function updateOwnerPricingRule(ruleId, payload) {
  return apiClient.put(`/owner/pricing-rules/${ruleId}`, payload);
}

export function deleteOwnerPricingRule(ruleId) {
  return apiClient.delete(`/owner/pricing-rules/${ruleId}`);
}

export function createOwnerPricingPreset(fieldId, payload) {
  return apiClient.post(`/owner/fields/${fieldId}/pricing-rules/preset`, payload);
}