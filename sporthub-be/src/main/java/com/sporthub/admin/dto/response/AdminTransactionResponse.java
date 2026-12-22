package com.sporthub.admin.dto.response;

import java.time.OffsetDateTime;

// DTO hiển thị 1 giao dịch Webhook trong trang Đối soát giao dịch QR của Admin
public record AdminTransactionResponse(
        Long id,
        String transactionRef,
        Long bookingId,
        String bookingCode,
        Integer amount,
        Integer bookingTotalAmount,
        Integer bookingPaidAmount,
        String bookingStatus,
        String content,
        String status,
        boolean isOverpaid,
        OffsetDateTime receivedAt
) {}
