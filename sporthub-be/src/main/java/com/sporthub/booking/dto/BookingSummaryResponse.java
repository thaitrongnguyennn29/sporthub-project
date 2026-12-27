package com.sporthub.booking.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;

// DTO tóm tắt 1 đơn đặt sân cho trang Lịch sử đặt sân (/my-bookings)
public record BookingSummaryResponse(
        String bookingCode,
        String status,
        String paymentMethod,
        String paymentStatus,
        Integer totalAmount,
        Integer depositAmount,
        Integer paidAmount,
        OffsetDateTime expiresAt,
        OffsetDateTime createdAt,
        LocalDate bookingDate,
        String startTime,
        String endTime,
        String subFieldName,
        String subFieldType,
        Long fieldId,
        String fieldName,
        String fieldAddress,
        String fieldPhone,
        String fieldCoverImage
) {}