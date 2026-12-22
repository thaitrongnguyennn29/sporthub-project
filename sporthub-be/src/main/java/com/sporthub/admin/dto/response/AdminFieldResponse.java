package com.sporthub.admin.dto.response;

import java.math.BigDecimal;

// DTO hiển thị 1 cụm sân trong trang Quản lý cụm sân của Admin
public record AdminFieldResponse(
        Long id,
        String name,
        String ward,
        String address,
        String phone,
        BigDecimal rating,
        Integer reviewsCount,
        String status,
        Long ownerId,
        String ownerName,
        String ownerUsername,
        String ownerPhone,
        String ownerStatus,
        int activeSubFieldsCount,
        int totalSubFieldsCount,
        long confirmedBookingsCount
) {}
