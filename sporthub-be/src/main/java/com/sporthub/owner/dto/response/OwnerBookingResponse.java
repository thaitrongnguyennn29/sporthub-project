package com.sporthub.owner.dto.response;

import java.time.LocalDate;
import java.time.OffsetDateTime;

public record OwnerBookingResponse(
        Long id,
        String bookingCode,
        Long fieldId,
        Long subFieldId,
        String subFieldName,
        String fieldType,
        LocalDate bookingDate,
        String startTime,
        String endTime,
        String customerName,
        String customerPhone,
        String customerEmail,
        String note,
        boolean isManualBooking,
        Integer totalAmount,
        Integer depositAmount,
        Integer paidAmount,
        Integer remainingAmount,
        String paymentMethod,
        String paymentStatus,
        String status,
        OffsetDateTime expiresAt,
        OffsetDateTime createdAt,
        OffsetDateTime confirmedAt
) {}
