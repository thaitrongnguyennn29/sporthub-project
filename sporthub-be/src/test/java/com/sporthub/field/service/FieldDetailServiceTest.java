package com.sporthub.field.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.dto.FieldDetailResponse;
import com.sporthub.field.dto.FieldScheduleResponse;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

// Bộ unit test cho FieldDetailService (xem chi tiết sân và lưới lịch trống/đã đặt theo ngày)
@ExtendWith(MockitoExtension.class)
class FieldDetailServiceTest {

    @Mock
    private FieldRepository fieldRepository;
    @Mock
    private SubFieldRepository subFieldRepository;
    @Mock
    private PricingRuleRepository pricingRuleRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private FieldService fieldService;

    private FieldDetailService service;

    // Chạy trước mỗi ca test: lắp các kho giả (mock) vào FieldDetailService thật
    @BeforeEach
    void setUp() {
        service = new FieldDetailService(
                fieldRepository, subFieldRepository, pricingRuleRepository, bookingRepository, fieldService
        );
    }

    // Lấy chi tiết sân: trả đúng giờ mở/đóng cửa + danh sách loại sân và báo 404 nếu sân không ACTIVE
    @Test
    void getFieldDetail_returnsOperatingHoursAndRejectsInactive() {
        Field field = new Field();
        field.setId(1L);
        field.setName("Sân Chảo Lửa");
        field.setStreetAddress("30 Phan Thúc Duyện");
        field.setWard("Phường 4");
        field.setCity("TP.HCM");
        field.setRating(new BigDecimal("4.8"));
        field.setReviewsCount(80);

        PricingRuleRepository.OperatingHoursRow hours = new PricingRuleRepository.OperatingHoursRow() {
            @Override
            public LocalTime getOpenTime() { return LocalTime.of(5, 30); }
            @Override
            public LocalTime getCloseTime() { return LocalTime.of(22, 0); }
        };

        when(fieldRepository.findByIdAndStatus(1L, "ACTIVE")).thenReturn(Optional.of(field));
        when(fieldService.loadSortedFieldTypes(List.of(1L))).thenReturn(Map.of(1L, List.of("Sân 5", "Sân 7")));
        when(pricingRuleRepository.findOperatingHoursByFieldId(1L)).thenReturn(hours);

        FieldDetailResponse res = service.getFieldDetail(1L);
        assertEquals("05:30", res.openTime());
        assertEquals("22:00", res.closeTime());
        assertEquals(List.of("Sân 5", "Sân 7"), res.fieldTypes());

        when(fieldRepository.findByIdAndStatus(99L, "ACTIVE")).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> service.getFieldDetail(99L));
    }

    // Lấy lưới lịch sân: gắn đúng 4 trạng thái AVAILABLE, BOOKED, HOLDING cho ngày tới và PAST cho ngày quá khứ
    @Test
    void getFieldSchedule_mapsAvailableBookedHoldingAndPastStatuses() {
        LocalDate tomorrow = ScheduleTimeUtils.nowVn().toLocalDate().plusDays(1);
        LocalDate yesterday = ScheduleTimeUtils.nowVn().toLocalDate().minusDays(1);

        SubField sf = new SubField();
        sf.setId(10L);
        sf.setFieldId(1L);
        sf.setName("Sân 5A");
        sf.setFieldType("Sân 5");
        sf.setStatus("ACTIVE");

        PricingRule r1 = new PricingRule();
        r1.setId(1L);
        r1.setFieldType("Sân 5");
        r1.setStartTime(LocalTime.of(16, 0));
        r1.setEndTime(LocalTime.of(17, 30));
        r1.setPrice(250000);
        r1.setDepositPercent((short) 30);

        PricingRule r2 = new PricingRule();
        r2.setId(2L);
        r2.setFieldType("Sân 5");
        r2.setStartTime(LocalTime.of(17, 30));
        r2.setEndTime(LocalTime.of(19, 0));
        r2.setPrice(400000);
        r2.setIsPeakHour(true);
        r2.setAllowPayLater(false);

        PricingRule r3 = new PricingRule();
        r3.setId(3L);
        r3.setFieldType("Sân 5");
        r3.setStartTime(LocalTime.of(19, 0));
        r3.setEndTime(LocalTime.of(20, 30));
        r3.setPrice(400000);

        Booking confirmed = new Booking();
        confirmed.setSubFieldId(10L);
        confirmed.setStartTime(LocalTime.of(17, 30));
        confirmed.setStatus("CONFIRMED");

        Booking pending = new Booking();
        pending.setSubFieldId(10L);
        pending.setStartTime(LocalTime.of(19, 0));
        pending.setStatus("PENDING");

        when(fieldRepository.existsByIdAndStatus(1L, "ACTIVE")).thenReturn(true);
        when(subFieldRepository.findByFieldIdAndStatusOrderByNameAsc(1L, "ACTIVE")).thenReturn(List.of(sf));
        when(pricingRuleRepository.findByFieldIdAndIsActiveTrueOrderByStartTimeAsc(1L)).thenReturn(List.of(r1, r2, r3));
        when(bookingRepository.findActiveBookingsForSchedule(eq(List.of(10L)), eq(tomorrow), any()))
                .thenReturn(List.of(confirmed, pending));

        FieldScheduleResponse futureSchedule = service.getFieldSchedule(1L, tomorrow);
        FieldScheduleResponse.ScheduleGroup group = futureSchedule.groups().getFirst();
        assertEquals(250000, group.minPrice());
        assertEquals(400000, group.maxPrice());
        assertEquals(1, group.availableCount());
        assertEquals(List.of("AVAILABLE", "BOOKED", "HOLDING"), group.subFields().getFirst().statuses());

        when(bookingRepository.findActiveBookingsForSchedule(eq(List.of(10L)), eq(yesterday), any()))
                .thenReturn(List.of());
        FieldScheduleResponse pastSchedule = service.getFieldSchedule(1L, yesterday);
        assertEquals(List.of("PAST", "PAST", "PAST"), pastSchedule.groups().getFirst().subFields().getFirst().statuses());
    }

    // Lấy lưới lịch trường hợp biên: sân không tồn tại/ẩn ném 404; sân chưa có sân con trả về danh sách nhóm rỗng
    @Test
    void getFieldSchedule_emptySubFieldsOrInactiveField() {
        when(fieldRepository.existsByIdAndStatus(99L, "ACTIVE")).thenReturn(false);
        assertThrows(NoSuchElementException.class, () -> service.getFieldSchedule(99L, null));

        when(fieldRepository.existsByIdAndStatus(1L, "ACTIVE")).thenReturn(true);
        when(subFieldRepository.findByFieldIdAndStatusOrderByNameAsc(1L, "ACTIVE")).thenReturn(List.of());
        FieldScheduleResponse res = service.getFieldSchedule(1L, null);
        assertTrue(res.groups().isEmpty());
    }
}