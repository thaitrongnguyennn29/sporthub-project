package com.sporthub.notification.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.event.BookingConfirmedEvent;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.SubFieldRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.format.DateTimeFormatter;

@Component
public class BookingNotificationListener {

    private static final DateTimeFormatter VN_DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final BookingRepository bookingRepository;
    private final SubFieldRepository subFieldRepository;
    private final FieldRepository fieldRepository;
    private final NotificationService notificationService;

    public BookingNotificationListener(
            BookingRepository bookingRepository,
            SubFieldRepository subFieldRepository,
            FieldRepository fieldRepository,
            NotificationService notificationService
    ) {
        this.bookingRepository = bookingRepository;
        this.subFieldRepository = subFieldRepository;
        this.fieldRepository = fieldRepository;
        this.notificationService = notificationService;
    }

    // ===== PHÁT THÔNG BÁO KHI ĐƠN CHỐT THÀNH CÔNG (CHUNG TRANSACTION TRƯỚC KHI COMMIT) =====
    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    public void handleBookingConfirmed(BookingConfirmedEvent event) {
        Booking booking = bookingRepository.findById(event.bookingId()).orElse(null);
        if (booking == null) return;

        SubField subField = subFieldRepository.findById(booking.getSubFieldId()).orElse(null);
        if (subField == null) return;

        Field field = fieldRepository.findById(subField.getFieldId()).orElse(null);
        if (field == null) return;

        String playDate = booking.getBookingDate().format(VN_DATE_FORMAT);
        String timeRange = ScheduleTimeUtils.formatTime(booking.getStartTime())
                + "–" + ScheduleTimeUtils.formatTime(booking.getEndTime());

        // 1. Báo Chủ sân có đơn đặt mới (cả Trả sau lẫn VietQR Webhook)
        notificationService.notifyUser(
                field.getOwnerId(),
                "OWNER_NEW_BOOKING",
                "Đơn đặt sân mới " + booking.getBookingCode(),
                booking.getCustomerName() + " vừa đặt " + subField.getName()
                        + " (" + field.getName() + ") ngày " + playDate + " lúc " + timeRange + ".",
                "/owner/schedule"
        );

        // 2. Báo Người chơi khi đặt bằng tài khoản đăng nhập (khách vãng lai userId = null sẽ tự bỏ qua)
        if (booking.getUserId() != null) {
            notificationService.notifyUser(
                    booking.getUserId(),
                    "BOOKING_CONFIRMED",
                    "Đặt sân thành công",
                    "Đơn " + booking.getBookingCode() + " tại " + field.getName()
                            + " (" + subField.getName() + ", " + playDate + " " + timeRange + ") đã được xác nhận.",
                    "/booking/" + booking.getBookingCode()
            );
        }
    }
}