package com.sporthub.admin.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class UpdateUserStatusRequest {

    @NotBlank(message = "Vui lòng chọn trạng thái tài khoản.")
    @Pattern(
            regexp = "ACTIVE|LOCKED",
            message = "Trạng thái chỉ chấp nhận ACTIVE hoặc LOCKED."
    )
    private String status;

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
