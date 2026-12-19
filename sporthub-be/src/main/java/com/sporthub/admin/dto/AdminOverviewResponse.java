package com.sporthub.admin.dto;

// Số liệu tổng quan toàn nền tảng cho Dashboard Admin
public record AdminOverviewResponse(
        long pendingOwnersCount,
        long totalPlayers,
        long totalOwners,
        long activeFieldsCount,
        long totalFieldsCount,
        long confirmedBookingsCount,
        long totalQrRevenue,
        long abnormalTransactionsCount
) {}