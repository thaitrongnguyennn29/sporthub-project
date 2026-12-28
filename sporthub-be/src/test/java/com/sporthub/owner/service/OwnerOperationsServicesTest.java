package com.sporthub.owner.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldCacheService;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.owner.dto.request.SaveFieldRequest;
import com.sporthub.owner.dto.response.OwnerFieldConfigResponse;
import com.sporthub.owner.dto.response.OwnerFieldOptionResponse;
import com.sporthub.owner.dto.response.OwnerOverviewResponse;
import com.sporthub.owner.dto.response.OwnerScheduleResponse;
import com.sporthub.user.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho nhóm vận hành Chủ sân: OwnerFieldService (cơ sở), OwnerOverviewService (doanh thu) và OwnerScheduleService (lưới lịch)
@ExtendWith(MockitoExtension.class)
class OwnerOperationsServicesTest {

    @Mock
    private OwnerAccessService ownerAccessService;
    @Mock
    private FieldRepository fieldRepository;
    @Mock
    private SubFieldRepository subFieldRepository;
    @Mock
    private PricingRuleRepository pricingRuleRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private FieldCacheService fieldCacheService;
    @Mock
    private NotificationService notificationService;

    private OwnerFieldService ownerFieldService;
    private OwnerOverviewService ownerOverviewService;
    private OwnerScheduleService ownerScheduleService;

    // Chạy trước mỗi ca test: khởi tạo 3 service vận hành Chủ sân thật với các kho giả (mock)
    @BeforeEach
    void setUp() {
        ownerFieldService = new OwnerFieldService(
                ownerAccessService, fieldRepository, subFieldRepository,
                pricingRuleRepository, fieldCacheService, notificationService
        );
        ownerOverviewService = new OwnerOverviewService(
                ownerAccessService, subFieldRepository, pricingRuleRepository, bookingRepository
        );
        ownerScheduleService = new OwnerScheduleService(
                ownerAccessService, subFieldRepository, pricingRuleRepository, bookingRepository
        );
    }

    // Hàm phụ: tạo nhanh 1 cơ sở sân bóng giả của Chủ sân 10L
    private Field buildField(Long id, String status) {
        Field f = new Field();
        f.setId(id);
        f.setOwnerId(10L);
        f.setName("Sân Chảo Lửa");
        f.setStreetAddress("30 Phan Thúc Duyện");
        f.setWard("Phường 4");
        f.setCity("TP.HCM");
        f.setPhone("0901234567");
        f.setStatus(status);
        return f;
    }

    // ===== 1. OWNER FIELD SERVICE =====
    // Quản lý cơ sở Chủ sân: lấy danh sách cơ sở + đếm sân con/bảng giá, chặn tạo cơ sở thứ 2 qua onboarding, tạo cơ sở đầu tiên (PENDING_APPROVAL) và cập nhật cơ sở (xóa cache)
    @Test
    void ownerFieldService_listsCreatesUpdatesAndBlocksSecondOnboarding() {
        Field f = buildField(1L, "ACTIVE");
        SubField sf = new SubField();
        sf.setId(5L);
        sf.setFieldId(1L);
        sf.setStatus("ACTIVE");
        PricingRule r = new PricingRule();
        r.setFieldId(1L);
        r.setIsActive(true);

        when(fieldRepository.findByOwnerIdOrderByIdAsc(10L)).thenReturn(List.of(f));
        when(subFieldRepository.findByFieldIdInAndStatusNotOrderByFieldIdAscNameAsc(List.of(1L), "DELETED"))
                .thenReturn(List.of(sf));
        when(pricingRuleRepository.findByFieldIdIn(List.of(1L))).thenReturn(List.of(r));

        List<OwnerFieldOptionResponse> fields = ownerFieldService.getOwnerFields(10L);
        assertEquals(1, fields.size());
        assertEquals(1, fields.getFirst().activeSubFields());
        assertEquals(1, fields.getFirst().activePricingRules());

        SaveFieldRequest req = new SaveFieldRequest();
        req.setName(" Sân Mới ");
        req.setStreetAddress(" 10 Lê Lợi ");
        req.setWard(" Bến Nghé ");
        req.setCity("   ");
        req.setPhone(" 0909888777 ");

        when(fieldRepository.countByOwnerId(10L)).thenReturn(1L, 0L);
        assertThrows(IllegalStateException.class, () -> ownerFieldService.createFirstField(10L, req));

        when(fieldRepository.save(any(Field.class))).thenAnswer(inv -> {
            Field saved = inv.getArgument(0);
            if (saved.getId() == null) {
                saved.setId(2L);
            }
            return saved;
        });
        when(subFieldRepository.findByFieldIdAndStatusNotOrderByNameAsc(2L, "DELETED")).thenReturn(List.of());
        when(pricingRuleRepository.findByFieldIdOrderByFieldTypeAscStartTimeAsc(2L)).thenReturn(List.of());

        OwnerFieldConfigResponse created = ownerFieldService.createFirstField(10L, req);
        assertEquals("PENDING_APPROVAL", created.field().status());
        assertEquals("TP.HCM", created.field().city());

        when(ownerAccessService.getOwnedFieldOrThrow(10L, 1L)).thenReturn(f);
        when(subFieldRepository.findByFieldIdAndStatusNotOrderByNameAsc(1L, "DELETED")).thenReturn(List.of());
        when(pricingRuleRepository.findByFieldIdOrderByFieldTypeAscStartTimeAsc(1L)).thenReturn(List.of());
        ownerFieldService.updateField(10L, 1L, req);
        verify(fieldCacheService).evictAll();
    }

    // Gửi yêu cầu duyệt công khai sân: chặn sân đã ACTIVE hoặc thiếu sân con/bảng giá; khi đủ điều kiện thì gửi thông báo cho Admin
    @Test
    void ownerFieldService_requestPublicApproval_enforcesReadinessAndNotifiesAdmins() {
        User owner = new User();
        owner.setId(10L);
        owner.setFullName("Chủ Sân A");
        when(ownerAccessService.verifyActiveOwner(10L)).thenReturn(owner);

        Field active = buildField(1L, "ACTIVE");
        when(ownerAccessService.getOwnedFieldOrThrow(10L, 1L)).thenReturn(active);
        assertThrows(IllegalStateException.class, () -> ownerFieldService.requestPublicApproval(10L, 1L));

        Field pending = buildField(2L, "PENDING_APPROVAL");
        when(ownerAccessService.getOwnedFieldOrThrow(10L, 2L)).thenReturn(pending);
        when(subFieldRepository.existsByFieldIdAndStatus(2L, "ACTIVE")).thenReturn(false, true);
        assertThrows(IllegalStateException.class, () -> ownerFieldService.requestPublicApproval(10L, 2L));

        when(pricingRuleRepository.existsByFieldIdAndIsActiveTrue(2L)).thenReturn(false, true);
        assertThrows(IllegalStateException.class, () -> ownerFieldService.requestPublicApproval(10L, 2L));

        ownerFieldService.requestPublicApproval(10L, 2L);
        verify(notificationService).notifyAllAdmins(
                eq("ADMIN_FIELD_PENDING"), anyString(), anyString(), eq("/admin/fields?status=PENDING_APPROVAL")
        );
    }

    // ===== 2. OWNER OVERVIEW SERVICE =====
    // Tổng quan doanh thu Chủ sân: xử lý sân chưa có sân con (trả 0 và đủ 7 ngày) và cộng đúng doanh thu đã thu, chờ thu, giá trị tháng
    @Test
    void ownerOverviewService_handlesEmptyAndPopulatedRevenueSeries() {
        Field f = buildField(1L, "ACTIVE");
        when(ownerAccessService.getOwnedFieldOrThrow(10L, 1L)).thenReturn(f);
        when(subFieldRepository.findByFieldIdOrderByNameAsc(1L)).thenReturn(List.of());
        when(pricingRuleRepository.findByFieldIdAndIsActiveTrueOrderByStartTimeAsc(1L)).thenReturn(List.of());

        OwnerOverviewResponse empty = ownerOverviewService.getOverview(10L, 1L);
        assertEquals(0, empty.todayBookingsCount());
        assertEquals(7, empty.revenueLast7Days().size());

        LocalDate today = ScheduleTimeUtils.nowVn().toLocalDate();
        SubField sf = new SubField();
        sf.setId(5L);
        sf.setName("Sân 5A");
        sf.setFieldType("Sân 5");
        sf.setStatus("ACTIVE");

        PricingRule rule = new PricingRule();
        rule.setFieldType("Sân 5");
        rule.setIsActive(true);

        Booking paid = new Booking();
        paid.setId(1L);
        paid.setSubFieldId(5L);
        paid.setBookingDate(today);
        paid.setStartTime(LocalTime.of(22, 0));
        paid.setEndTime(LocalTime.of(23, 30));
        paid.setTotalAmount(350000);
        paid.setPaidAmount(350000);
        paid.setPaymentStatus("PAID");
        paid.setStatus("CONFIRMED");

        Booking partial = new Booking();
        partial.setId(2L);
        partial.setSubFieldId(5L);
        partial.setBookingDate(today);
        partial.setStartTime(LocalTime.of(18, 0));
        partial.setEndTime(LocalTime.of(19, 30));
        partial.setTotalAmount(400000);
        partial.setPaidAmount(120000);
        partial.setPaymentStatus("PARTIALLY_PAID");
        partial.setStatus("CONFIRMED");

        when(subFieldRepository.findByFieldIdOrderByNameAsc(1L)).thenReturn(List.of(sf));
        when(pricingRuleRepository.findByFieldIdAndIsActiveTrueOrderByStartTimeAsc(1L)).thenReturn(List.of(rule));
        when(bookingRepository.findConfirmedBySubFieldIdsAndDateRange(eq(List.of(5L)), any(), any()))
                .thenReturn(List.of(paid, partial));
        when(bookingRepository.countUnpaidConfirmedBySubFieldIds(List.of(5L))).thenReturn(1L);

        OwnerOverviewResponse res = ownerOverviewService.getOverview(10L, 1L);
        assertEquals(2, res.todayBookingsCount());
        assertEquals(470000L, res.todayCollectedRevenue());
        assertEquals(280000L, res.todayPendingCollectAmount());
        assertEquals(1, res.todayUnpaidBookingsCount());
        assertEquals(750000L, res.monthTotalBookingValue());
        assertEquals(7, res.revenueLast7Days().size());
    }

    // ===== 3. OWNER SCHEDULE SERVICE =====
    // Lưới lịch Chủ sân: trả rỗng nếu chưa có sân con; phân loại đúng 5 trạng thái ô (BOOKED_PAID, BOOKED_UNPAID, HOLDING, MAINTENANCE và PAST)
    @Test
    void ownerScheduleService_resolvesAllCellStatesAndEmptyFallback() {
        when(subFieldRepository.findByFieldIdAndStatusNotOrderByNameAsc(1L, "DELETED")).thenReturn(List.of());
        assertTrue(ownerScheduleService.getSchedule(10L, 1L, null).groups().isEmpty());

        LocalDate tomorrow = ScheduleTimeUtils.nowVn().toLocalDate().plusDays(1);
        LocalDate yesterday = ScheduleTimeUtils.nowVn().toLocalDate().minusDays(1);

        SubField activeSf = new SubField();
        activeSf.setId(5L);
        activeSf.setName("Sân 5A");
        activeSf.setFieldType("Sân 5");
        activeSf.setStatus("ACTIVE");

        SubField maintSf = new SubField();
        maintSf.setId(6L);
        maintSf.setName("Sân 5B");
        maintSf.setFieldType("Sân 5");
        maintSf.setStatus("MAINTENANCE");

        PricingRule r1 = new PricingRule();
        r1.setId(1L);
        r1.setFieldType("Sân 5");
        r1.setStartTime(LocalTime.of(16, 0));
        r1.setEndTime(LocalTime.of(17, 30));
        r1.setPrice(250000);

        PricingRule r2 = new PricingRule();
        r2.setId(2L);
        r2.setFieldType("Sân 5");
        r2.setStartTime(LocalTime.of(17, 30));
        r2.setEndTime(LocalTime.of(19, 0));
        r2.setPrice(400000);

        PricingRule r3 = new PricingRule();
        r3.setId(3L);
        r3.setFieldType("Sân 5");
        r3.setStartTime(LocalTime.of(19, 0));
        r3.setEndTime(LocalTime.of(20, 30));
        r3.setPrice(400000);

        Booking paid = new Booking();
        paid.setId(1L);
        paid.setSubFieldId(5L);
        paid.setStartTime(LocalTime.of(16, 0));
        paid.setStatus("CONFIRMED");
        paid.setPaymentStatus("PAID");

        Booking unpaid = new Booking();
        unpaid.setId(2L);
        unpaid.setSubFieldId(5L);
        unpaid.setStartTime(LocalTime.of(17, 30));
        unpaid.setStatus("CONFIRMED");
        unpaid.setPaymentStatus("UNPAID");

        Booking holding = new Booking();
        holding.setId(3L);
        holding.setSubFieldId(5L);
        holding.setStartTime(LocalTime.of(19, 0));
        holding.setStatus("PENDING");

        when(subFieldRepository.findByFieldIdAndStatusNotOrderByNameAsc(1L, "DELETED"))
                .thenReturn(List.of(activeSf, maintSf));
        when(pricingRuleRepository.findByFieldIdAndIsActiveTrueOrderByStartTimeAsc(1L))
                .thenReturn(List.of(r1, r2, r3));
        when(bookingRepository.findActiveBookingsForSchedule(eq(List.of(5L, 6L)), eq(tomorrow), any()))
                .thenReturn(List.of(paid, unpaid, holding));

        OwnerScheduleResponse future = ownerScheduleService.getSchedule(10L, 1L, tomorrow);
        OwnerScheduleResponse.OwnerScheduleGroup group = future.groups().getFirst();
        assertEquals(2, group.bookedCount());
        assertEquals(1, group.unpaidCount());
        assertEquals(
                List.of("BOOKED_PAID", "BOOKED_UNPAID", "HOLDING"),
                group.subFields().get(0).cells().stream().map(OwnerScheduleResponse.OwnerScheduleCell::state).toList()
        );
        assertEquals(
                List.of("MAINTENANCE", "MAINTENANCE", "MAINTENANCE"),
                group.subFields().get(1).cells().stream().map(OwnerScheduleResponse.OwnerScheduleCell::state).toList()
        );

        when(bookingRepository.findActiveBookingsForSchedule(eq(List.of(5L, 6L)), eq(yesterday), any()))
                .thenReturn(List.of());
        OwnerScheduleResponse past = ownerScheduleService.getSchedule(10L, 1L, yesterday);
        assertEquals("PAST", past.groups().getFirst().subFields().getFirst().cells().getFirst().state());
    }
}