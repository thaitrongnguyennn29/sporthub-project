package com.sporthub.booking.event;

// Sự kiện phát ra khi 1 đơn đặt sân chuyển sang CONFIRMED (trả sau hoặc VietQR Webhook)
public record BookingConfirmedEvent(Long bookingId) {}