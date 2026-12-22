package com.sporthub.admin.dto.request;

import com.sporthub.owner.dto.request.SaveFieldRequest;
import jakarta.validation.constraints.NotNull;

public class AdminCreateFieldRequest extends SaveFieldRequest {

    @NotNull(message = "Vui lòng chọn tài khoản chủ sân.")
    private Long ownerId;

    public Long getOwnerId() { return ownerId; }
    public void setOwnerId(Long ownerId) { this.ownerId = ownerId; }
}
