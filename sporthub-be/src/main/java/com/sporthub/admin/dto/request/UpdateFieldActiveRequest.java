package com.sporthub.admin.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class UpdateFieldActiveRequest {

    @NotBlank(message = "Vui lòng chọn trạng thái cụm sân.")
    @Pattern(
            regexp = "ACTIVE|HIDDEN",
            message = "Trạng thái cụm sân chỉ hỗ trợ ACTIVE (duyệt/mở lại) hoặc HIDDEN (ẩn sân)."
    )
    private String status;

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
