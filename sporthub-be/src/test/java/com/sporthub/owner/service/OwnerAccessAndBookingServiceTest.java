package com.sporthub.owner.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.booking.service.BookingService;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.owner.dto.request.CreateOwnerBookingRequest;
import com.sporthub.owner.dto.response.OwnerBookingResponse;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho OwnerAccessService (chống IDOR chủ sân) và OwnerBookingService (lọc đơn, tạo đơn thủ công, thu tiền, hủy đơn)
@ExtendWith(MockitoExtension.class)
class OwnerAccessAndBookingServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private FieldRepository fieldRepository;
    @Mock
    private OwnerAccessService ownerAccessServiceMock;
    @Mock
    private SubFieldRepository subFieldRepository;
    @Mock
    private PricingRuleRepository pricingRuleRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private BookingService bookingService;
    @Mock
    private NotificationService notificationService;

    private OwnerAccessService realAccessService;
    private OwnerBookingService ownerBookingService;

    // Chạy trước mỗi ca test: khởi tạo OwnerAccessService thật và OwnerBookingService với các kho giả
    @BeforeEach
    void setUp() {
        realAccessService = new OwnerAccessService(userRepository, fieldRepository);
        ownerBookingService = new OwnerBookingService(
                ownerAccessServiceMock, subFieldRepository, pricingRuleRepository,
                bookingRepository, bookingService, notificationService
        );
    }

    // Hàm phụ: tạo nhanh 1 sân bóng giả gắn với ownerId
    private Field buildField(Long id, Long ownerId) {
        Field f = new Field();
        f.setId(id);
        f.setOwnerId(ownerId);
        f.setName("Sân Chảo Lửa");
        f.setPhone("0901234567");
        return f;
    }

    // Hàm phụ: tạo nhanh 1 sân con giả theo trạng thái
    private SubField buildSubField(Long id, Long fieldId, String status) {
        SubField sf = new SubField();
        sf.setId(id);
        sf.setFieldId(fieldId);
        sf.setName("Sân 5A");
        sf.setFieldType("Sân 5");
        sf.setStatus(status);
        return sf;
    }

    // ===== 1. KIỂM TRA QUYỀN SỞ HỮU & CHỐNG IDOR (OwnerAccessService) =====
    // Kiểm tra quyền Chủ sân: chấp nhận chủ sân ACTIVE sở hữu đúng sân; chặn tài khoản khóa (401), truy cập chéo sân chủ khác (403) và sân không tồn tại (404)
    @Test
    void ownerAccessService_verifiesActiveOwnerAndBlocksIdor() {
        User owner = new User();
        owner.setId(10L);
        owner.setRole("FIELD_OWNER");
        owner.setStatus("ACTIVE");
        when(userRepository.findById(10L)).thenReturn(Optional.of(owner));
        assertEquals(owner, realAccessService.verifyActiveOwner(10L));

        User locked = new User();
        locked.setId(11L);
        locked.setRole("FIELD_OWNER");
        locked.setStatus("LOCKED");
        when(userRepository.findById(11L)).thenReturn(Optional.of(locked));
        assertThrows(SecurityException.class, () -> realAccessService.verifyActiveOwner(11L));

        Field field = buildField(1L, 10L);
        when(fieldRepository.findById(1L)).thenReturn(Optional.of(field));
        assertEquals(field, realAccessService.getOwnedFieldOrThrow(10L, 1L));
        assertThrows(AccessDeniedException.class, () -> realAccessService.getOwnedFieldOrThrow(99L, 1L));

        when(fieldRepository.findById(404L)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> realAccessService.getOwnedFieldOrThrow(10L, 404L));
    }

    // ===== 2. LỌC ĐƠN & TẠO ĐƠN THỦ CÔNG (OwnerBookingService) =====
    // Lọc danh sách đơn của Chủ sân: tách đúng nhóm cần thu tiền (NEED_PAYMENT + tính tiền còn lại), đơn đã đóng (CLOSED) và lọc theo từ khóa không dấu
    @Test
    void getBookings_filtersByNeedPaymentClosedDateAndKeyword() {
        SubField sf = buildSubField(5L, 1L, "ACTIVE");
        LocalDate day = LocalDate.of(2026, 12, 30);

        Booking needPay = new Booking();
        needPay.setId(1L);
        needPay.setBookingCode("SPH00000001");
        needPay.setSubFieldId(5L);
        needPay.setBookingDate(day);
        needPay.setStartTime(LocalTime.of(18, 0));
        needPay.setEndTime(LocalTime.of(19, 30));
        needPay.setCustomerName("Nguyễn Thủ Đức");
        needPay.setCustomerPhone("0901111111");
        needPay.setTotalAmount(350000);
        needPay.setPaidAmount(100000);
        needPay.setPaymentStatus("PARTIALLY_PAID");
        needPay.setStatus("CONFIRMED");

        Booking cancelled = new Booking();
        cancelled.setId(2L);
        cancelled.setBookingCode("SPH00000002");
        cancelled.setSubFieldId(5L);
        cancelled.setBookingDate(day);
        cancelled.setStartTime(LocalTime.of(20, 0));
        cancelled.setEndTime(LocalTime.of(21, 30));
        cancelled.setCustomerName("Trần Văn B");
        cancelled.setCustomerPhone("0902222222");
        cancelled.setTotalAmount(350000);
        cancelled.setPaidAmount(0);
        cancelled.setPaymentStatus("UNPAID");
        cancelled.setStatus("CANCELLED");

        when(subFieldRepository.findByFieldIdOrderByNameAsc(1L)).thenReturn(List.of(sf));
        when(bookingRepository.findBySubFieldIdInOrderByBookingDateDescStartTimeDescCreatedAtDesc(List.of(5L)))
                .thenReturn(List.of(needPay, cancelled));

        List<OwnerBookingResponse> needPaymentList = ownerBookingService.getBookings(
                10L, 1L, "NEED_PAYMENT", day, "thu duc"
        );
        assertEquals(1, needPaymentList.size());
        assertEquals(250000, needPaymentList.getFirst().remainingAmount());

        List<OwnerBookingResponse> closedList = ownerBookingService.getBookings(
                10L, 1L, "CLOSED", day, null
        );
        assertEquals(1, closedList.size());
        assertEquals("CANCELLED", closedList.getFirst().status());
    }

    // Chủ sân tạo đơn thủ công: chặn sân con thuộc cơ sở khác hoặc đang bảo trì; khi hợp lệ thì gọi BookingService tạo đơn và trả cờ isManualBooking
    @Test
    void createManualBooking_validatesSubFieldAndDelegatesToBookingService() {
        CreateOwnerBookingRequest req = new CreateOwnerBookingRequest();
        req.setSubFieldId(5L);
        req.setPricingRuleId(20L);
        req.setBookingDate(LocalDate.of(2026, 12, 30));
        req.setCustomerName("Khách Zalo");
        req.setCustomerPhone("0909888777");
        req.setMarkPaidNow(true);

        when(subFieldRepository.findById(5L)).thenReturn(Optional.of(buildSubField(5L, 2L, "ACTIVE")));
        assertThrows(IllegalArgumentException.class, () -> ownerBookingService.createManualBooking(10L, 1L, req));

        when(subFieldRepository.findById(5L)).thenReturn(Optional.of(buildSubField(5L, 1L, "MAINTENANCE")));
        assertThrows(IllegalStateException.class, () -> ownerBookingService.createManualBooking(10L, 1L, req));

        SubField activeSf = buildSubField(5L, 1L, "ACTIVE");
        PricingRule rule = new PricingRule();
        rule.setId(20L);
        rule.setFieldId(1L);
        rule.setFieldType("Sân 5");
        rule.setIsActive(true);

        Booking saved = new Booking();
        saved.setId(99L);
        saved.setBookingCode("SPHMANUAL99");
        saved.setSubFieldId(5L);
        saved.setTotalAmount(300000);
        saved.setPaidAmount(300000);
        saved.setDepositAmount(0);
        saved.setPaymentMethod("PAY_LATER");
        saved.setPaymentStatus("PAID");
        saved.setStatus("CONFIRMED");

        when(subFieldRepository.findById(5L)).thenReturn(Optional.of(activeSf));
        when(pricingRuleRepository.findById(20L)).thenReturn(Optional.of(rule));
        when(bookingService.createManualConfirmedBooking(
                eq(activeSf), eq(rule), eq(req.getBookingDate()),
                eq("Khách Zalo"), eq("0909888777"), any(), eq(true)
        )).thenReturn(saved);

        OwnerBookingResponse res = ownerBookingService.createManualBooking(10L, 1L, req);
        assertEquals("SPHMANUAL99", res.bookingCode());
        assertEquals(true, res.isManualBooking());
    }

    // ===== 3. THU TIỀN & HỦY ĐƠN CHƯA THANH TOÁN =====
    // Chủ sân xác nhận đã thu đủ tiền tại sân: chuyển PARTIALLY_PAID -> PAID và chặn bấm thu lại đơn đã PAID
    @Test
    void markBookingPaid_marksPaidAndRejectsAlreadyPaid() {
        SubField sf = buildSubField(5L, 1L, "ACTIVE");
        Booking booking = new Booking();
        booking.setId(1L);
        booking.setSubFieldId(5L);
        booking.setTotalAmount(350000);
        booking.setPaidAmount(105000);
        booking.setPaymentStatus("PARTIALLY_PAID");
        booking.setStatus("CONFIRMED");

        when(bookingRepository.findById(1L)).thenReturn(Optional.of(booking));
        when(subFieldRepository.findById(5L)).thenReturn(Optional.of(sf));
        when(ownerAccessServiceMock.getOwnedFieldOrThrow(10L, 1L)).thenReturn(buildField(1L, 10L));
        when(bookingRepository.save(booking)).thenReturn(booking);

        OwnerBookingResponse res = ownerBookingService.markBookingPaid(10L, 1L);
        assertEquals("PAID", res.paymentStatus());
        assertEquals(350000, res.paidAmount());

        assertThrows(IllegalStateException.class, () -> ownerBookingService.markBookingPaid(10L, 1L));
    }

    // Chủ sân hủy đơn chưa thanh toán: đổi sang CANCELLED + gửi thông báo cho Người chơi; chặn hủy đơn đã cọc/trả tiền
    @Test
    void cancelUnpaidBooking_cancelsAndNotifiesPlayerButBlocksPaidBooking() {
        SubField sf = buildSubField(5L, 1L, "ACTIVE");
        Booking unpaid = new Booking();
        unpaid.setId(2L);
        unpaid.setBookingCode("SPHUNPAID02");
        unpaid.setSubFieldId(5L);
        unpaid.setUserId(77L);
        unpaid.setTotalAmount(300000);
        unpaid.setPaidAmount(0);
        unpaid.setPaymentStatus("UNPAID");
        unpaid.setStatus("CONFIRMED");

        when(bookingRepository.findById(2L)).thenReturn(Optional.of(unpaid));
        when(subFieldRepository.findById(5L)).thenReturn(Optional.of(sf));
        when(ownerAccessServiceMock.getOwnedFieldOrThrow(10L, 1L)).thenReturn(buildField(1L, 10L));
        when(bookingRepository.save(unpaid)).thenReturn(unpaid);

        OwnerBookingResponse res = ownerBookingService.cancelUnpaidBooking(10L, 2L);
        assertEquals("CANCELLED", res.status());
        verify(notificationService).notifyUser(
                eq(77L), eq("BOOKING_CANCELLED"), anyString(), anyString(), eq("/booking/SPHUNPAID02")
        );

        Booking paid = new Booking();
        paid.setId(3L);
        paid.setSubFieldId(5L);
        paid.setPaidAmount(100000);
        paid.setPaymentStatus("PARTIALLY_PAID");
        paid.setStatus("CONFIRMED");
        when(bookingRepository.findById(3L)).thenReturn(Optional.of(paid));
        assertThrows(IllegalStateException.class, () -> ownerBookingService.cancelUnpaidBooking(10L, 3L));
    }
}