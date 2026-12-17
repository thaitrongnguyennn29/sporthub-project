package com.sporthub.booking.dto;

import java.time.OffsetDateTime;

public record BookingResponse(
        String bookingCode,
        String status,
        String paymentMethod,
        String paymentStatus,
        Integer totalAmount,
        Integer depositAmount,
        Integer paidAmount,
        OffsetDateTime expiresAt,
        OffsetDateTime confirmedAt,
        boolean allowPayLater,
        int depositPercent
) {}