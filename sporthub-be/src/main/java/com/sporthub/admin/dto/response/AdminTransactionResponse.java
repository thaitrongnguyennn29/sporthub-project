package com.sporthub.admin.dto.response;

import java.time.LocalDate;
import java.time.OffsetDateTime;

// DTO hiển thị 1 giao dịch chuyển khoản VietQR trong trang Đối soát giao dịch của Admin
public record AdminTransactionResponse(
        Long id,
        String transactionRef,
        Long bookingId,
        String bookingCode,
        Integer amount,
        Integer bookingTotalAmount,
        Integer bookingDepositAmount,
        Integer bookingPaidAmount,
        String bookingStatus,
        String bookingPaymentStatus,
        String content,
        String status,
        boolean isOverpaid,
        OffsetDateTime receivedAt,
        String customerName,
        String customerPhone,
        String customerEmail,
        String fieldName,
        String subFieldName,
        LocalDate bookingDate,
        String startTime,
        String endTime
) {}