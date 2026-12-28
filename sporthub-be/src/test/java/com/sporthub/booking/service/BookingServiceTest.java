package com.sporthub.booking.service;

import com.sporthub.booking.dto.BookingResponse;
import com.sporthub.booking.dto.ConfirmBookingRequest;
import com.sporthub.booking.dto.CreateBookingRequest;
import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.event.BookingConfirmedEvent;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.notification.service.NotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZonedDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho BookingService (luồng tạo giữ chỗ 180s, đặt thủ công, xác nhận trả sau và chính sách hủy 3 giờ)
@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private FieldRepository fieldRepository;
    @Mock
    private SubFieldRepository subFieldRepository;
    @Mock
    private PricingRuleRepository pricingRuleRepository;
    @Mock
    private SlotLockService slotLockService;
    @Mock
    private ApplicationEventPublisher eventPublisher;
    @Mock
    private NotificationService notificationService;

    private BookingService bookingService;

    // Chạy trước mỗi ca test: lắp các kho giả và dịch vụ khóa Redis giả vào BookingService thật
    @BeforeEach
    void setUp() {
        bookingService = new BookingService(
                bookingRepository, fieldRepository, subFieldRepository,
                pricingRuleRepository, slotLockService, eventPublisher, notificationService
        );
    }

    // Hàm phụ: tạo 1 sân con đang hoạt động (ACTIVE) giả trong RAM
    private SubField buildActiveSubField() {
        SubField sf = new SubField();
        sf.setId(10L);
        sf.setFieldId(1L);
        sf.setName("Sân 5A");
        sf.setFieldType("5");
        sf.setStatus("ACTIVE");
        return sf;
    }

    // Hàm phụ: tạo 1 khung giá đang hoạt động giả (tùy chọn cho phép trả sau hay không)
    private PricingRule buildActiveRule(boolean allowPayLater) {
        PricingRule rule = new PricingRule();
        rule.setId(20L);
        rule.setFieldId(1L);
        rule.setFieldType("5");
        rule.setStartTime(LocalTime.of(18, 0));
        rule.setEndTime(LocalTime.of(19, 30));
        rule.setPrice(350000);
        rule.setDepositPercent((short) 30);
        rule.setAllowPayLater(allowPayLater);
        rule.setIsActive(true);
        return rule;
    }

    // Hàm phụ: tạo yêu cầu đặt sân trực tuyến giả theo ngày truyền vào
    private CreateBookingRequest buildCreateRequest(LocalDate date) {
        CreateBookingRequest req = new CreateBookingRequest();
        req.setSubFieldId(10L);
        req.setPricingRuleId(20L);
        req.setBookingDate(date);
        req.setCustomerName("  Nguyễn Văn An ");
        req.setCustomerPhone(" 0901234567 ");
        req.setCustomerEmail("  an@sporthub.vn ");
        req.setNote("  Đá giao hữu ");
        return req;
    }

    // ===== 1. TẠO ĐƠN GIỮ CHỖ & ĐƠN THỦ CÔNG =====
    // Tạo đơn trực tuyến hợp lệ: xin khóa Redis, giải phóng đơn hết hạn, lưu đơn PENDING 180s (tính cọc 30%) rồi nhả khóa
    @Test
    void createBooking_validOnlineBooking_acquiresLockSavesAndReleasesLock() {
        LocalDate tomorrow = ScheduleTimeUtils.nowVn().toLocalDate().plusDays(1);
        SubField sf = buildActiveSubField();
        PricingRule rule = buildActiveRule(true);

        when(subFieldRepository.findById(10L)).thenReturn(Optional.of(sf));
        when(fieldRepository.existsByIdAndStatus(1L, "ACTIVE")).thenReturn(true);
        when(pricingRuleRepository.findById(20L)).thenReturn(Optional.of(rule));
        when(slotLockService.tryAcquireLock(10L, tomorrow, rule.getStartTime())).thenReturn("lock-1");
        when(bookingRepository.saveAndFlush(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingResponse res = bookingService.createBooking(buildCreateRequest(tomorrow), 7L);

        assertTrue(res.bookingCode().startsWith("SPH"));
        assertEquals(11, res.bookingCode().length());
        assertEquals("PENDING", res.status());
        assertEquals(350000, res.totalAmount());
        assertEquals(105000, res.depositAmount());
        assertNotNull(res.expiresAt());
        verify(bookingRepository).expireOverdueSlotBookings(eq(10L), eq(tomorrow), eq(rule.getStartTime()), any());
        verify(slotLockService).releaseLock(10L, tomorrow, rule.getStartTime(), "lock-1");
    }

    // Chặn đặt trực tuyến ở ngày quá khứ (-1 ngày) hoặc vượt quá giới hạn +7 ngày (400)
    @Test
    void createBooking_pastSlotOrBeyondSevenDays_throwsIllegalArgument() {
        LocalDate today = ScheduleTimeUtils.nowVn().toLocalDate();
        when(subFieldRepository.findById(10L)).thenReturn(Optional.of(buildActiveSubField()));
        when(fieldRepository.existsByIdAndStatus(1L, "ACTIVE")).thenReturn(true);
        when(pricingRuleRepository.findById(20L)).thenReturn(Optional.of(buildActiveRule(true)));

        assertThrows(IllegalArgumentException.class,
                () -> bookingService.createBooking(buildCreateRequest(today.minusDays(1)), 7L));
        assertThrows(IllegalArgumentException.class,
                () -> bookingService.createBooking(buildCreateRequest(today.plusDays(8)), 7L));
    }

    // Chặn đặt khi sân con đang bảo trì, sân chính chưa ACTIVE hoặc khung giá không khớp loại sân
    @Test
    void createBooking_inactiveSubFieldFieldOrRuleMismatch_throwsIllegalArgument() {
        LocalDate tomorrow = ScheduleTimeUtils.nowVn().toLocalDate().plusDays(1);

        SubField maintenance = buildActiveSubField();
        maintenance.setStatus("MAINTENANCE");
        when(subFieldRepository.findById(10L)).thenReturn(Optional.of(maintenance));
        assertThrows(IllegalArgumentException.class,
                () -> bookingService.createBooking(buildCreateRequest(tomorrow), 7L));

        when(subFieldRepository.findById(10L)).thenReturn(Optional.of(buildActiveSubField()));
        when(fieldRepository.existsByIdAndStatus(1L, "ACTIVE")).thenReturn(false);
        assertThrows(IllegalArgumentException.class,
                () -> bookingService.createBooking(buildCreateRequest(tomorrow), 7L));

        PricingRule wrongType = buildActiveRule(true);
        wrongType.setFieldType("7");
        when(fieldRepository.existsByIdAndStatus(1L, "ACTIVE")).thenReturn(true);
        when(pricingRuleRepository.findById(20L)).thenReturn(Optional.of(wrongType));
        assertThrows(IllegalArgumentException.class,
                () -> bookingService.createBooking(buildCreateRequest(tomorrow), 7L));
    }

    // Chặn đặt trùng khi không xin được khóa Redis (đang có người khác đặt cùng ô) -> ném 409 và không lưu DB
    @Test
    void createBooking_slotLockContended_throwsIllegalState() {
        LocalDate tomorrow = ScheduleTimeUtils.nowVn().toLocalDate().plusDays(1);
        PricingRule rule = buildActiveRule(true);

        when(subFieldRepository.findById(10L)).thenReturn(Optional.of(buildActiveSubField()));
        when(fieldRepository.existsByIdAndStatus(1L, "ACTIVE")).thenReturn(true);
        when(pricingRuleRepository.findById(20L)).thenReturn(Optional.of(rule));
        when(slotLockService.tryAcquireLock(10L, tomorrow, rule.getStartTime())).thenReturn(null);

        assertThrows(IllegalStateException.class,
                () -> bookingService.createBooking(buildCreateRequest(tomorrow), 7L));
        verify(bookingRepository, never()).saveAndFlush(any());
    }

    // Chủ sân tạo đơn thủ công (khách gọi điện/Zalo): cho phép đặt xa quá +7 ngày, chốt CONFIRMED ngay với trạng thái PAID hoặc UNPAID
    @Test
    void createManualConfirmedBooking_allowsBeyondSevenDaysAndSetsPaymentStatus() {
        LocalDate farDate = ScheduleTimeUtils.nowVn().toLocalDate().plusDays(15);
        SubField sf = buildActiveSubField();
        PricingRule rule = buildActiveRule(false);

        when(slotLockService.tryAcquireLock(10L, farDate, rule.getStartTime())).thenReturn("lock-m");
        when(bookingRepository.saveAndFlush(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        Booking paid = bookingService.createManualConfirmedBooking(
                sf, rule, farDate, " Khách Zalo ", " 0909999999 ", "  ", true
        );
        assertEquals("CONFIRMED", paid.getStatus());
        assertEquals("PAID", paid.getPaymentStatus());
        assertEquals(350000, paid.getPaidAmount());
        assertEquals(0, paid.getDepositAmount());
        assertNull(paid.getUserId());

        Booking unpaid = bookingService.createManualConfirmedBooking(
                sf, rule, farDate, "Khách ĐT", "0908888888", null, false
        );
        assertEquals("UNPAID", unpaid.getPaymentStatus());
        assertEquals(0, unpaid.getPaidAmount());
    }

    // ===== 2. XÁC NHẬN ĐƠN ĐẶT SÂN (BƯỚC 4) =====
    // Xác nhận đơn trả sau (PAY_LATER) ở giờ thường: đổi sang CONFIRMED, phát sự kiện gửi mail; gọi lặp lại vẫn an toàn (idempotent)
    @Test
    void confirmBooking_payLaterNormalSlot_confirmsAndPublishesEvent() {
        Booking booking = new Booking();
        booking.setId(50L);
        booking.setBookingCode("SPH12345678");
        booking.setSubFieldId(10L);
        booking.setUserId(7L);
        booking.setStartTime(LocalTime.of(18, 0));
        booking.setStatus("PENDING");
        booking.setTotalAmount(350000);
        booking.setDepositAmount(105000);
        booking.setExpiresAt(ScheduleTimeUtils.nowVn().toOffsetDateTime().plusMinutes(2));

        ConfirmBookingRequest req = new ConfirmBookingRequest();
        req.setPaymentMethod("PAY_LATER");

        when(bookingRepository.findByBookingCode("SPH12345678")).thenReturn(Optional.of(booking));
        when(subFieldRepository.findById(10L)).thenReturn(Optional.of(buildActiveSubField()));
        when(pricingRuleRepository.findFirstByFieldIdAndFieldTypeAndStartTimeAndIsActiveTrue(
                1L, "5", LocalTime.of(18, 0)
        )).thenReturn(Optional.of(buildActiveRule(true)));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));

        BookingResponse res = bookingService.confirmBooking("SPH12345678", req, 7L);

        assertEquals("CONFIRMED", res.status());
        assertEquals("PAY_LATER", res.paymentMethod());
        assertNull(res.expiresAt());
        verify(eventPublisher).publishEvent(any(BookingConfirmedEvent.class));

        // Gọi lặp cùng phương thức trả kết quả idempotent
        BookingResponse repeated = bookingService.confirmBooking("SPH12345678", req, 7L);
        assertEquals("CONFIRMED", repeated.status());
    }

    // Chặn xác nhận sai quy tắc: cấm PAY_LATER ở giờ vàng, cấm gọi confirm trực tiếp cho QR_DEPOSIT, và đổi sang EXPIRED nếu hết giờ giữ chỗ
    @Test
    void confirmBooking_peakHourQrOrExpired_rejectsAppropriately() {
        OffsetDateTime now = ScheduleTimeUtils.nowVn().toOffsetDateTime();
        Booking booking = new Booking();
        booking.setBookingCode("SPH12345678");
        booking.setSubFieldId(10L);
        booking.setUserId(7L);
        booking.setStartTime(LocalTime.of(18, 0));
        booking.setStatus("PENDING");
        booking.setExpiresAt(now.plusMinutes(2));

        when(bookingRepository.findByBookingCode("SPH12345678")).thenReturn(Optional.of(booking));
        when(subFieldRepository.findById(10L)).thenReturn(Optional.of(buildActiveSubField()));
        when(pricingRuleRepository.findFirstByFieldIdAndFieldTypeAndStartTimeAndIsActiveTrue(
                1L, "5", LocalTime.of(18, 0)
        )).thenReturn(Optional.of(buildActiveRule(false)));

        ConfirmBookingRequest payLater = new ConfirmBookingRequest();
        payLater.setPaymentMethod("PAY_LATER");
        assertThrows(IllegalArgumentException.class,
                () -> bookingService.confirmBooking("SPH12345678", payLater, 7L));

        ConfirmBookingRequest qr = new ConfirmBookingRequest();
        qr.setPaymentMethod("QR_DEPOSIT");
        assertThrows(IllegalArgumentException.class,
                () -> bookingService.confirmBooking("SPH12345678", qr, 7L));

        booking.setExpiresAt(now.minusSeconds(10));
        when(bookingRepository.save(booking)).thenReturn(booking);
        assertThrows(IllegalStateException.class,
                () -> bookingService.confirmBooking("SPH12345678", payLater, 7L));
        assertEquals("EXPIRED", booking.getStatus());
    }

    // ===== 3. HỦY ĐƠN & CHÍNH SÁCH 3 GIỜ / CHỐNG IDOR =====
    // Hủy đơn hợp lệ: hủy đơn PENDING (không cần báo chủ sân) và hủy đơn trả sau trước giờ đá >= 3 giờ (gửi thông báo cho chủ sân)
    @Test
    void cancelBooking_pendingAndPayLaterMoreThan3Hours_cancelsAndNotifiesOwner() {
        Booking pending = new Booking();
        pending.setBookingCode("SPHPENDING1");
        pending.setUserId(7L);
        pending.setStatus("PENDING");
        when(bookingRepository.findByBookingCode("SPHPENDING1")).thenReturn(Optional.of(pending));
        when(bookingRepository.save(pending)).thenReturn(pending);

        BookingResponse pendingRes = bookingService.cancelBooking("SPHPENDING1", 7L);
        assertEquals("CANCELLED", pendingRes.status());
        verify(notificationService, never()).notifyUser(any(), anyString(), anyString(), anyString(), anyString());

        LocalDate inTwoDays = ScheduleTimeUtils.nowVn().toLocalDate().plusDays(2);
        Booking confirmed = new Booking();
        confirmed.setBookingCode("SPHCONFIRM1");
        confirmed.setSubFieldId(10L);
        confirmed.setUserId(7L);
        confirmed.setCustomerName("Nguyễn Văn An");
        confirmed.setBookingDate(inTwoDays);
        confirmed.setStartTime(LocalTime.of(18, 0));
        confirmed.setEndTime(LocalTime.of(19, 30));
        confirmed.setStatus("CONFIRMED");
        confirmed.setPaymentMethod("PAY_LATER");
        confirmed.setPaymentStatus("UNPAID");
        confirmed.setDepositAmount(105000);
        confirmed.setPaidAmount(0);

        Field field = new Field();
        field.setId(1L);
        field.setOwnerId(99L);
        field.setName("Sân Chảo Lửa");

        when(bookingRepository.findByBookingCode("SPHCONFIRM1")).thenReturn(Optional.of(confirmed));
        when(bookingRepository.save(confirmed)).thenReturn(confirmed);
        when(subFieldRepository.findById(10L)).thenReturn(Optional.of(buildActiveSubField()));
        when(fieldRepository.findById(1L)).thenReturn(Optional.of(field));

        BookingResponse confirmedRes = bookingService.cancelBooking("SPHCONFIRM1", 7L);
        assertEquals("CANCELLED", confirmedRes.status());
        verify(notificationService).notifyUser(
                eq(99L), eq("BOOKING_CANCELLED"), anyString(), anyString(),
                eq("/owner/schedule?view=bookings&status=CLOSED")
        );
    }

    // Chặn các ca hủy không hợp lệ: người lạ hủy ké (IDOR), đơn thủ công của chủ sân, đơn đã cọc tiền và đơn sát giờ đá (< 3 giờ)
    @Test
    void cancelBooking_rejectsOtherUserManualPaidAndUnder3Hours() {
        Booking otherUser = new Booking();
        otherUser.setBookingCode("SPHIDOR0001");
        otherUser.setUserId(7L);
        otherUser.setStatus("CONFIRMED");
        when(bookingRepository.findByBookingCode("SPHIDOR0001")).thenReturn(Optional.of(otherUser));
        assertThrows(AccessDeniedException.class, () -> bookingService.cancelBooking("SPHIDOR0001", 8L));

        Booking manual = new Booking();
        manual.setBookingCode("SPHMANUAL01");
        manual.setUserId(null);
        manual.setDepositAmount(0);
        manual.setStatus("CONFIRMED");
        when(bookingRepository.findByBookingCode("SPHMANUAL01")).thenReturn(Optional.of(manual));
        assertThrows(IllegalStateException.class, () -> bookingService.cancelBooking("SPHMANUAL01", null));

        Booking deposited = new Booking();
        deposited.setBookingCode("SPHPAID0001");
        deposited.setUserId(7L);
        deposited.setDepositAmount(105000);
        deposited.setPaidAmount(105000);
        deposited.setPaymentMethod("QR_DEPOSIT");
        deposited.setPaymentStatus("PARTIALLY_PAID");
        deposited.setStatus("CONFIRMED");
        when(bookingRepository.findByBookingCode("SPHPAID0001")).thenReturn(Optional.of(deposited));
        assertThrows(IllegalStateException.class, () -> bookingService.cancelBooking("SPHPAID0001", 7L));

        ZonedDateTime soon = ScheduleTimeUtils.nowVn().plusMinutes(90);
        Booking tooClose = new Booking();
        tooClose.setBookingCode("SPHSOON0001");
        tooClose.setUserId(7L);
        tooClose.setDepositAmount(105000);
        tooClose.setPaidAmount(0);
        tooClose.setPaymentMethod("PAY_LATER");
        tooClose.setPaymentStatus("UNPAID");
        tooClose.setStatus("CONFIRMED");
        tooClose.setBookingDate(soon.toLocalDate());
        tooClose.setStartTime(soon.toLocalTime());
        when(bookingRepository.findByBookingCode("SPHSOON0001")).thenReturn(Optional.of(tooClose));
        assertThrows(IllegalStateException.class, () -> bookingService.cancelBooking("SPHSOON0001", 7L));
    }

    // Tác vụ nền quét đơn giữ chỗ quá hạn: gọi đúng câu cập nhật hết hạn ở BookingRepository
    @Test
    void expireOverdueBookings_delegatesToRepository() {
        bookingService.expireOverdueBookings();
        verify(bookingRepository).expireAllOverduePending(any(OffsetDateTime.class));
    }
}