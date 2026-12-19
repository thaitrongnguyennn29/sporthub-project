package com.sporthub.admin.dto;

import jakarta.validation.constraints.NotNull;

public class UpdateFieldActiveRequest {

    @NotNull(message = "Vui lòng chọn trạng thái hiển thị cụm sân.")
    private Boolean isActive;

    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }
}