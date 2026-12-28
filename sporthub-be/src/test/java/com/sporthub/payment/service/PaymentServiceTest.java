package com.sporthub.payment.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.event.BookingConfirmedEvent;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.payment.dto.PaymentWebhookRequest;
import com.sporthub.payment.dto.PaymentWebhookResponse;
import com.sporthub.payment.entity.PaymentTransaction;
import com.sporthub.payment.repository.PaymentTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho PaymentService (xử lý Webhook VietQR: xác thực bí mật, chống trùng giao dịch, cọc/trả đủ/chuyển dư/chuyển thiếu)
@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    private static final String SECRET = "test-webhook-secret";

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private PaymentTransactionRepository paymentTransactionRepository;
    @Mock
    private ApplicationEventPublisher eventPublisher;
    @Mock
    private NotificationService notificationService;

    private PaymentService paymentService;

    // Chạy trước mỗi ca test: khởi tạo PaymentService thật với kho giả và mã bí mật Webhook giả
    @BeforeEach
    void setUp() {
        paymentService = new PaymentService(
                bookingRepository, paymentTransactionRepository,
                eventPublisher, notificationService, SECRET
        );
    }

    // Hàm phụ: tạo nhanh 1 payload Webhook ngân hàng giả (mã giao dịch, số tiền, nội dung chuyển khoản)
    private PaymentWebhookRequest buildWebhook(String txRef, int amount, String content) {
        PaymentWebhookRequest req = new PaymentWebhookRequest();
        req.setTransactionRef(txRef);
        req.setAmount(amount);
        req.setContent(content);
        return req;
    }

    // Hàm phụ: tạo nhanh 1 đơn đặt sân đang chờ thanh toán (PENDING, tổng 350k, cọc 105k, còn hạn 2 phút)
    private Booking buildPendingBooking() {
        Booking booking = new Booking();
        booking.setId(100L);
        booking.setBookingCode("SPH7K4M9P2X");
        booking.setStatus("PENDING");
        booking.setPaymentStatus("UNPAID");
        booking.setTotalAmount(350000);
        booking.setDepositAmount(105000);
        booking.setPaidAmount(0);
        booking.setExpiresAt(ScheduleTimeUtils.nowVn().toOffsetDateTime().plusMinutes(2));
        return booking;
    }

    // Webhook thiếu hoặc sai X-Webhook-Secret -> chặn ngay bằng SecurityException (401)
    @Test
    void processWebhook_invalidOrMissingSecret_throwsSecurityException() {
        PaymentWebhookRequest req = buildWebhook("TX01", 105000, "SPH7K4M9P2X");

        assertThrows(SecurityException.class, () -> paymentService.processWebhook(null, req));
        assertThrows(SecurityException.class, () -> paymentService.processWebhook("   ", req));
        assertThrows(SecurityException.class, () -> paymentService.processWebhook("wrong-secret", req));
    }

    // Webhook gửi trùng mã giao dịch (transactionRef) -> trả DUPLICATE_IGNORED, không xử lý lại (Idempotency)
    @Test
    void processWebhook_duplicateTransactionRef_returnsDuplicateIgnored() {
        when(paymentTransactionRepository.existsByTransactionRef("TX-DUP")).thenReturn(true);

        PaymentWebhookResponse res = paymentService.processWebhook(
                SECRET, buildWebhook("TX-DUP", 105000, "Thanh toan SPH7K4M9P2X")
        );

        assertEquals("DUPLICATE_IGNORED", res.result());
        verify(bookingRepository, never()).findByBookingCode(anyString());
        verify(paymentTransactionRepository, never()).save(any());
    }

    // Nội dung chuyển khoản không chứa mã đơn hợp lệ -> lưu giao dịch bất thường BOOKING_NOT_FOUND và báo Admin
    @Test
    void processWebhook_bookingNotFound_savesAbnormalTxAndNotifiesAdmins() {
        when(paymentTransactionRepository.existsByTransactionRef("TX-404")).thenReturn(false);

        PaymentWebhookResponse res = paymentService.processWebhook(
                SECRET, buildWebhook("TX-404", 200000, "Chuyen tien khong co ma don")
        );

        assertEquals("BOOKING_NOT_FOUND", res.result());
        verify(paymentTransactionRepository).save(any(PaymentTransaction.class));
        verify(notificationService).notifyAllAdmins(
                eq("ADMIN_TX_ABNORMAL"), anyString(), anyString(), eq("/admin/transactions?status=ABNORMAL")
        );
    }

    // Tiền về sau khi đơn đã quá hạn giữ chỗ 180s -> đổi đơn sang EXPIRED, trả BOOKING_NOT_PENDING và báo Admin
    @Test
    void processWebhook_expiredPendingBooking_marksExpiredAndReturnsBookingNotPending() {
        Booking booking = buildPendingBooking();
        booking.setExpiresAt(ScheduleTimeUtils.nowVn().toOffsetDateTime().minusSeconds(30));

        when(paymentTransactionRepository.existsByTransactionRef("TX-EXP")).thenReturn(false);
        when(bookingRepository.findByBookingCode("SPH7K4M9P2X")).thenReturn(Optional.of(booking));

        PaymentWebhookResponse res = paymentService.processWebhook(
                SECRET, buildWebhook("TX-EXP", 105000, "CK sph7k4m9p2x")
        );

        assertEquals("BOOKING_NOT_PENDING", res.result());
        assertEquals("EXPIRED", booking.getStatus());
        verify(bookingRepository).save(booking);
        verify(eventPublisher, never()).publishEvent(any());
        verify(notificationService).notifyAllAdmins(
                eq("ADMIN_TX_ABNORMAL"), anyString(), anyString(), eq("/admin/transactions?status=ABNORMAL")
        );
    }

    // Khách chuyển thiếu tiền cọc (80k < 105k) -> giữ nguyên đơn PENDING, trả INSUFFICIENT_AMOUNT và báo Admin
    @Test
    void processWebhook_insufficientAmount_savesAbnormalTxAndDoesNotConfirm() {
        Booking booking = buildPendingBooking();
        when(paymentTransactionRepository.existsByTransactionRef("TX-LOW")).thenReturn(false);
        when(bookingRepository.findByBookingCode("SPH7K4M9P2X")).thenReturn(Optional.of(booking));

        PaymentWebhookResponse res = paymentService.processWebhook(
                SECRET, buildWebhook("TX-LOW", 80000, "SPH7K4M9P2X")
        );

        assertEquals("INSUFFICIENT_AMOUNT", res.result());
        assertEquals("PENDING", booking.getStatus());
        verify(eventPublisher, never()).publishEvent(any());
        verify(notificationService).notifyAllAdmins(
                eq("ADMIN_TX_ABNORMAL"), anyString(), anyString(), eq("/admin/transactions?status=ABNORMAL")
        );
    }

    // Khách chuyển đúng tiền cọc (105k) -> chốt CONFIRMED + QR_DEPOSIT + PARTIALLY_PAID và gửi sự kiện mail
    @Test
    void processWebhook_depositAmount_confirmsAsPartiallyPaid() {
        Booking booking = buildPendingBooking();
        when(paymentTransactionRepository.existsByTransactionRef("TX-DEP")).thenReturn(false);
        when(bookingRepository.findByBookingCode("SPH7K4M9P2X")).thenReturn(Optional.of(booking));

        PaymentWebhookResponse res = paymentService.processWebhook(
                SECRET, buildWebhook("TX-DEP", 105000, "Thanh toan SPH7K4M9P2X")
        );

        assertEquals("CONFIRMED", res.result());
        assertEquals("QR_DEPOSIT", booking.getPaymentMethod());
        assertEquals("PARTIALLY_PAID", booking.getPaymentStatus());
        assertEquals(105000, res.paidAmount());
        verify(eventPublisher).publishEvent(any(BookingConfirmedEvent.class));
        verify(notificationService, never()).notifyAllAdmins(anyString(), anyString(), anyString(), anyString());
    }

    // Khách chuyển đúng toàn bộ tiền sân (350k) -> chốt CONFIRMED + QR_FULL + PAID và không báo bất thường
    @Test
    void processWebhook_exactFullAmount_confirmsAsPaidWithoutAlert() {
        Booking booking = buildPendingBooking();
        when(paymentTransactionRepository.existsByTransactionRef("TX-FULL")).thenReturn(false);
        when(bookingRepository.findByBookingCode("SPH7K4M9P2X")).thenReturn(Optional.of(booking));

        PaymentWebhookResponse res = paymentService.processWebhook(
                SECRET, buildWebhook("TX-FULL", 350000, "SPH7K4M9P2X")
        );

        assertEquals("CONFIRMED", res.result());
        assertEquals("QR_FULL", booking.getPaymentMethod());
        assertEquals("PAID", booking.getPaymentStatus());
        assertEquals(350000, res.paidAmount());
        verify(eventPublisher).publishEvent(any(BookingConfirmedEvent.class));
        verify(notificationService, never()).notifyAllAdmins(anyString(), anyString(), anyString(), anyString());
    }

    // Khách chuyển dư tiền (500k > 350k) -> chốt PAID, ghim paidAmount = 350k (không vượt tổng), lưu gốc 500k và báo Admin đối soát
    @Test
    void processWebhook_overpaidAmount_capsPaidAmountAndNotifiesAdmins() {
        Booking booking = buildPendingBooking();
        when(paymentTransactionRepository.existsByTransactionRef("TX-OVER")).thenReturn(false);
        when(bookingRepository.findByBookingCode("SPH7K4M9P2X")).thenReturn(Optional.of(booking));

        PaymentWebhookResponse res = paymentService.processWebhook(
                SECRET, buildWebhook("TX-OVER", 500000, "SPH7K4M9P2X")
        );

        assertEquals("CONFIRMED", res.result());
        assertEquals("PAID", res.paymentStatus());
        assertEquals(350000, res.paidAmount());
        ArgumentCaptor<PaymentTransaction> txCaptor = ArgumentCaptor.forClass(PaymentTransaction.class);
        verify(paymentTransactionRepository).save(txCaptor.capture());
        assertEquals(500000, txCaptor.getValue().getAmount());
        verify(eventPublisher).publishEvent(any(BookingConfirmedEvent.class));
        verify(notificationService).notifyAllAdmins(
                eq("ADMIN_TX_ABNORMAL"), eq("Khách chuyển khoản dư tiền"), anyString(),
                eq("/admin/transactions?status=ABNORMAL")
        );
    }
}