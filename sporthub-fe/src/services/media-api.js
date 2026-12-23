import apiClient from "./api-client";

// ===== TẢI ẢNH LÊN CLOUDINARY QUA BACKEND (POST /api/media/images) =====
export function uploadMediaImage(file, purpose = "FIELD_COVER") {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("purpose", purpose);
  return apiClient.post("/media/images", formData);
}