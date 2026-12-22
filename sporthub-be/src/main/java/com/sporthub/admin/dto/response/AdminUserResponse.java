package com.sporthub.admin.dto.response;

import java.time.OffsetDateTime;

// DTO hiển thị 1 tài khoản trong bảng Quản lý tài khoản Admin
public record AdminUserResponse(
        Long id,
        String username,
        String fullName,
        String phone,
        String email,
        String role,
        String status,
        OffsetDateTime createdAt
) {}
