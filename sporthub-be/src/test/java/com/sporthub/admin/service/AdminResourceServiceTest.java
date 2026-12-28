package com.sporthub.admin.service;

import com.sporthub.admin.dto.response.AdminFieldResponse;
import com.sporthub.admin.dto.response.AdminTransactionResponse;
import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldCacheService;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.payment.entity.PaymentTransaction;
import com.sporthub.payment.repository.PaymentTransactionRepository;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho AdminResourceService (Admin quản lý danh sách sân, duyệt sân và đối soát giao dịch QR)
@ExtendWith(MockitoExtension.class)
class AdminResourceServiceTest {

    @Mock
    private AdminService adminService;
    @Mock
    private FieldRepository fieldRepository;
    @Mock
    private PricingRuleRepository pricingRuleRepository;
    @Mock
    private SubFieldRepository subFieldRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private PaymentTransactionRepository paymentTransactionRepository;
    @Mock
    private FieldCacheService fieldCacheService;
    @Mock
    private NotificationService notificationService;

    private AdminResourceService service;

    // Chạy trước mỗi ca test: lắp các kho giả (mock) vào AdminResourceService thật
    @BeforeEach
    void setUp() {
        service = new AdminResourceService(
                adminService, fieldRepository, pricingRuleRepository, subFieldRepository,
                userRepository, bookingRepository, paymentTransactionRepository,
                fieldCacheService, notificationService
        );
    }

    // Hàm phụ: tạo nhanh 1 sân bóng giả trong RAM để dùng chung cho các ca test
    private Field buildField(Long id, Long ownerId, String name, String status) {
        Field f = new Field();
        f.setId(id);
        f.setOwnerId(ownerId);
        f.setName(name);
        f.setStreetAddress("10 Võ Văn Ngân");
        f.setWard("Bình Thọ");
        f.setCity("TP.HCM");
        f.setStatus(status);
        return f;
    }

    // Lấy danh sách sân cho Admin: ưu tiên đưa sân chờ duyệt lên đầu và loại trừ sân con đã xóa (DELETED)
    @Test
    void getFields_prioritizesPendingAndExcludesDeletedSubFields() {
        Field active = buildField(1L, 10L, "Sân A", "ACTIVE");
        Field pending = buildField(2L, 10L, "Sân Thủ Đức", "PENDING_APPROVAL");

        User owner = new User();
        owner.setId(10L);
        owner.setFullName("Chủ Sân");
        owner.setUsername("owner10");

        SubField sfActive = new SubField();
        sfActive.setFieldId(2L);
        sfActive.setStatus("ACTIVE");
        SubField sfDeleted = new SubField();
        sfDeleted.setFieldId(2L);
        sfDeleted.setStatus("DELETED");

        when(fieldRepository.findAllByOrderByIdAsc()).thenReturn(List.of(active, pending));
        when(userRepository.findAllById(any())).thenReturn(List.of(owner));
        when(subFieldRepository.findAll()).thenReturn(List.of(sfActive, sfDeleted));
        when(bookingRepository.countConfirmedBookingsByField()).thenReturn(List.of());

        List<AdminFieldResponse> res = service.getFields(1L, null, null);
        assertEquals(List.of(2L, 1L), res.stream().map(AdminFieldResponse::id).toList());
        assertEquals(1, res.getFirst().totalSubFieldsCount());
        assertEquals(1, res.getFirst().activeSubFieldsCount());
    }

    // Cập nhật trạng thái sân: chặn trạng thái sai, bắt buộc đủ sân con + bảng giá trước khi duyệt ACTIVE, xóa cache và gửi thông báo cho Chủ sân
    @Test
    void updateFieldStatus_enforcesReadinessChecksAndNotifiesOwner() {
        Field pending = buildField(2L, 10L, "Sân Mới", "PENDING_APPROVAL");
        when(fieldRepository.findById(2L)).thenReturn(Optional.of(pending));

        assertThrows(IllegalArgumentException.class, () -> service.updateFieldStatus(1L, 2L, "INVALID"));

        when(subFieldRepository.existsByFieldIdAndStatus(2L, "ACTIVE")).thenReturn(false, true);
        assertThrows(IllegalStateException.class, () -> service.updateFieldStatus(1L, 2L, "ACTIVE"));

        when(pricingRuleRepository.existsByFieldIdAndIsActiveTrue(2L)).thenReturn(false, true);
        assertThrows(IllegalStateException.class, () -> service.updateFieldStatus(1L, 2L, "ACTIVE"));

        when(fieldRepository.save(pending)).thenReturn(pending);
        when(userRepository.findById(10L)).thenReturn(Optional.empty());
        when(subFieldRepository.findByFieldIdAndStatusNotOrderByNameAsc(2L, "DELETED")).thenReturn(List.of());
        when(bookingRepository.countConfirmedBookingsByField()).thenReturn(List.of());

        AdminFieldResponse approved = service.updateFieldStatus(1L, 2L, "ACTIVE");
        assertEquals("ACTIVE", approved.status());
        verify(fieldCacheService).evictAll();
        verify(notificationService).notifyUser(
                eq(10L), eq("OWNER_FIELD_APPROVED"), anyString(), anyString(), eq("/owner/field")
        );

        AdminFieldResponse hidden = service.updateFieldStatus(1L, 2L, "HIDDEN");
        assertEquals("HIDDEN", hidden.status());
        verify(notificationService).notifyUser(
                eq(10L), eq("OWNER_FIELD_HIDDEN"), anyString(), anyString(), eq("/owner/field")
        );
    }

    // Đối soát giao dịch QR: tách đúng 3 nhóm lọc CONFIRMED (hợp lệ), OVERPAID (chuyển dư) và ABNORMAL (bất thường gồm chuyển dư + sai mã)
    @Test
    void getTransactions_separatesConfirmedOverpaidAndAbnormalCorrectly() {
        PaymentTransaction normalTx = new PaymentTransaction();
        normalTx.setId(1L);
        normalTx.setBookingId(100L);
        normalTx.setBookingCode("SPHNORMAL01");
        normalTx.setTransactionRef("TX-1");
        normalTx.setAmount(350000);
        normalTx.setStatus("CONFIRMED");

        PaymentTransaction overpaidTx = new PaymentTransaction();
        overpaidTx.setId(2L);
        overpaidTx.setBookingId(100L);
        overpaidTx.setBookingCode("SPHNORMAL01");
        overpaidTx.setTransactionRef("TX-2");
        overpaidTx.setAmount(500000);
        overpaidTx.setStatus("CONFIRMED");

        PaymentTransaction missingTx = new PaymentTransaction();
        missingTx.setId(3L);
        missingTx.setTransactionRef("TX-3");
        missingTx.setAmount(100000);
        missingTx.setStatus("BOOKING_NOT_FOUND");

        Booking booking = new Booking();
        booking.setId(100L);
        booking.setSubFieldId(5L);
        booking.setTotalAmount(350000);
        booking.setDepositAmount(105000);
        booking.setCustomerName("Nguyễn Văn A");
        booking.setBookingDate(LocalDate.of(2026, 12, 30));
        booking.setStartTime(LocalTime.of(18, 0));
        booking.setEndTime(LocalTime.of(19, 30));

        SubField sf = new SubField();
        sf.setId(5L);
        sf.setFieldId(1L);
        sf.setName("Sân 5A");

        Field field = buildField(1L, 10L, "Sân Chảo Lửa", "ACTIVE");

        when(paymentTransactionRepository.findAllByOrderByReceivedAtDesc())
                .thenReturn(List.of(normalTx, overpaidTx, missingTx));
        when(bookingRepository.findAllById(any())).thenReturn(List.of(booking));
        when(subFieldRepository.findAllById(any())).thenReturn(List.of(sf));
        when(fieldRepository.findAllById(any())).thenReturn(List.of(field));

        List<AdminTransactionResponse> confirmedOnly = service.getTransactions(1L, "CONFIRMED", null);
        assertEquals(1, confirmedOnly.size());
        assertEquals("TX-1", confirmedOnly.getFirst().transactionRef());

        List<AdminTransactionResponse> overpaidOnly = service.getTransactions(1L, "OVERPAID", null);
        assertEquals(1, overpaidOnly.size());
        assertEquals("TX-2", overpaidOnly.getFirst().transactionRef());
        assertTrue(overpaidOnly.getFirst().isOverpaid());
        assertEquals("Sân Chảo Lửa", overpaidOnly.getFirst().fieldName());

        List<AdminTransactionResponse> abnormalAll = service.getTransactions(1L, "ABNORMAL", null);
        assertEquals(2, abnormalAll.size()); // Gồm cả OVERPAID và BOOKING_NOT_FOUND
    }
}