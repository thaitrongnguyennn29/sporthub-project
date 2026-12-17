package com.sporthub.booking.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;

// DTO trả về đầy đủ chi tiết 1 đơn đặt sân cho trang /bookings/:bookingCode (Bước 4 & Bước 5)
public record BookingDetailResponse(
        // 1. Trạng thái & tiền đơn hàng
        String bookingCode,
        String status,
        String paymentMethod,
        String paymentStatus,
        Integer totalAmount,
        Integer depositAmount,
        Integer paidAmount,
        OffsetDateTime expiresAt,
        OffsetDateTime confirmedAt,
        OffsetDateTime createdAt,

        // 2. Lịch sân & quy tắc giá
        LocalDate bookingDate,
        String startTime,
        String endTime,
        boolean isPeakHour,
        boolean allowPayLater,
        int depositPercent,

        // 3. Thông tin người đặt
        String customerName,
        String customerPhone,
        String customerEmail,
        String note,

        // 4. Thông tin sân con & cụm sân
        Long subFieldId,
        String subFieldName,
        String subFieldType,
        Long fieldId,
        String fieldName,
        String fieldAddress,
        String fieldPhone,
        String fieldCoverImage,
        String fieldGoogleMapsUrl
) {}