package com.sporthub.payment.dto;

public record PaymentWebhookResponse(
        String result,         // CONFIRMED | DUPLICATE_IGNORED | INSUFFICIENT_AMOUNT | BOOKING_NOT_FOUND | BOOKING_NOT_PENDING
        String message,
        String bookingCode,
        String bookingStatus,
        String paymentStatus,
        Integer paidAmount
) {}