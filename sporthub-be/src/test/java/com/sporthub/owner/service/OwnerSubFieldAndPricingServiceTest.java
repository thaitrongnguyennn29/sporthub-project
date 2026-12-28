package com.sporthub.owner.service;

import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldCacheService;
import com.sporthub.owner.dto.request.CreatePricingPresetRequest;
import com.sporthub.owner.dto.request.SavePricingRuleRequest;
import com.sporthub.owner.dto.request.SaveSubFieldRequest;
import com.sporthub.owner.dto.response.OwnerPricingRuleResponse;
import com.sporthub.owner.dto.response.OwnerSubFieldResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho OwnerSubFieldService (quản lý sân con) và OwnerPricingService (bảng giá, giờ vàng, tạo nhanh 11 ca)
@ExtendWith(MockitoExtension.class)
class OwnerSubFieldAndPricingServiceTest {

    @Mock
    private OwnerAccessService ownerAccessService;
    @Mock
    private SubFieldRepository subFieldRepository;
    @Mock
    private PricingRuleRepository pricingRuleRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private FieldCacheService fieldCacheService;

    private OwnerSubFieldService subFieldService;
    private OwnerPricingService pricingService;

    // Chạy trước mỗi ca test: khởi tạo OwnerSubFieldService và OwnerPricingService với các kho giả (mock)
    @BeforeEach
    void setUp() {
        subFieldService = new OwnerSubFieldService(
                ownerAccessService, subFieldRepository, bookingRepository, fieldCacheService
        );
        pricingService = new OwnerPricingService(
                ownerAccessService, pricingRuleRepository, bookingRepository
        );
    }

    // ===== 1. QUẢN LÝ SÂN CON (OwnerSubFieldService) =====
    // Tạo sân con mới: chặn trùng tên trong cùng cơ sở; khi hợp lệ thì lưu trạng thái ACTIVE và xóa cache sân
    @Test
    void createSubField_savesActiveAndBlocksDuplicateName() {
        SaveSubFieldRequest req = new SaveSubFieldRequest();
        req.setName(" Sân 5A ");
        req.setFieldType("Sân 5");

        when(subFieldRepository.existsByFieldIdAndNameIgnoreCaseAndStatusNot(1L, "Sân 5A", "DELETED"))
                .thenReturn(true, false);
        assertThrows(IllegalStateException.class, () -> subFieldService.createSubField(10L, 1L, req));

        when(subFieldRepository.save(any(SubField.class))).thenAnswer(inv -> {
            SubField sf = inv.getArgument(0);
            sf.setId(5L);
            return sf;
        });

        OwnerSubFieldResponse res = subFieldService.createSubField(10L, 1L, req);
        assertEquals("ACTIVE", res.status());
        assertEquals("Sân 5A", res.name());
        verify(fieldCacheService).evictAll();
    }

    // Cập nhật & xóa mềm sân con: cho đổi sang MAINTENANCE; chặn xóa nếu còn đơn sắp đá, ngược lại đánh dấu DELETED
    @Test
    void updateAndDeleteSubField_handlesMaintenanceAndBlocksUpcomingBooking() {
        SubField sf = new SubField();
        sf.setId(5L);
        sf.setFieldId(1L);
        sf.setName("Sân 5A");
        sf.setFieldType("Sân 5");
        sf.setStatus("ACTIVE");

        SaveSubFieldRequest toMaintenance = new SaveSubFieldRequest();
        toMaintenance.setStatus("MAINTENANCE");
        when(subFieldRepository.findById(5L)).thenReturn(Optional.of(sf));
        when(subFieldRepository.save(sf)).thenReturn(sf);

        OwnerSubFieldResponse updated = subFieldService.updateSubField(10L, 5L, toMaintenance);
        assertEquals("MAINTENANCE", updated.status());

        when(bookingRepository.existsUpcomingActiveBookingForSubField(eq(5L), any(), any(), any()))
                .thenReturn(true, false);
        assertThrows(IllegalStateException.class, () -> subFieldService.deleteSubField(10L, 5L));

        subFieldService.deleteSubField(10L, 5L);
        assertEquals("DELETED", sf.getStatus());
    }

    // ===== 2. BẢNG GIÁ & QUY TẮC GIỜ VÀNG / CHỒNG CA (OwnerPricingService) =====
    // Tạo khung giá mới: chặn bật trả sau ở giờ vàng, chặn thời lượng ca sai chuẩn (45 phút) và chặn khung giờ chồng lấn ca cũ
    @Test
    void createPricingRule_rejectsPeakPayLaterInvalidDurationAndOverlap() {
        SavePricingRuleRequest peakPayLater = new SavePricingRuleRequest();
        peakPayLater.setFieldType("Sân 5");
        peakPayLater.setStartTime("18:00");
        peakPayLater.setEndTime("19:30");
        peakPayLater.setPrice(400000);
        peakPayLater.setIsPeakHour(true);
        peakPayLater.setAllowPayLater(true);
        assertThrows(IllegalArgumentException.class, () -> pricingService.createPricingRule(10L, 1L, peakPayLater));

        SavePricingRuleRequest badDuration = new SavePricingRuleRequest();
        badDuration.setFieldType("Sân 5");
        badDuration.setStartTime("08:00");
        badDuration.setEndTime("08:45");
        badDuration.setPrice(200000);
        assertThrows(IllegalArgumentException.class, () -> pricingService.createPricingRule(10L, 1L, badDuration));

        PricingRule existing = new PricingRule();
        existing.setId(1L);
        existing.setFieldId(1L);
        existing.setFieldType("Sân 5");
        existing.setStartTime(LocalTime.of(17, 30));
        existing.setEndTime(LocalTime.of(19, 0));
        existing.setIsActive(true);
        when(pricingRuleRepository.findByFieldIdOrderByFieldTypeAscStartTimeAsc(1L))
                .thenReturn(List.of(existing));

        SavePricingRuleRequest overlap = new SavePricingRuleRequest();
        overlap.setFieldType("Sân 5");
        overlap.setStartTime("18:00");
        overlap.setEndTime("19:30");
        overlap.setPrice(400000);
        overlap.setIsPeakHour(true);
        overlap.setAllowPayLater(false);
        overlap.setIsActive(true);
        assertThrows(IllegalStateException.class, () -> pricingService.createPricingRule(10L, 1L, overlap));
    }

    // Tạo nhanh bộ khung giá mẫu (preset): sinh đủ 11 ca từ 05:30–22:00 (3 ca giờ vàng từ 17:30 cấm trả sau) và chặn tạo lặp
    @Test
    void createPricingPreset_generatesElevenSlotsWithPeakFrom1730() {
        CreatePricingPresetRequest req = new CreatePricingPresetRequest();
        req.setFieldType("Sân 7");
        req.setNormalPrice(300000);
        req.setPeakPrice(500000);
        req.setDepositPercent((short) 30);

        when(pricingRuleRepository.existsByFieldIdAndFieldType(1L, "Sân 7")).thenReturn(false, true);
        when(pricingRuleRepository.saveAll(any())).thenAnswer(inv -> inv.getArgument(0));

        List<OwnerPricingRuleResponse> slots = pricingService.createPricingPreset(10L, 1L, req);

        assertEquals(11, slots.size());
        assertEquals("05:30", slots.getFirst().startTime());
        assertEquals("22:00", slots.getLast().endTime());
        long peakCount = slots.stream().filter(OwnerPricingRuleResponse::isPeakHour).count();
        assertEquals(3, peakCount); // 17:30, 19:00, 20:30
        assertFalse(slots.getLast().allowPayLater());

        assertThrows(IllegalStateException.class, () -> pricingService.createPricingPreset(10L, 1L, req));
    }

    // Xóa khung giá: chặn xóa khi đang có đơn sắp đá ở khung giờ đó; cho phép xóa khi khung giờ trống
    @Test
    void deletePricingRule_blocksWhenUpcomingBookingExistsAndDeletesWhenFree() {
        PricingRule rule = new PricingRule();
        rule.setId(30L);
        rule.setFieldId(1L);
        rule.setFieldType("Sân 5");
        rule.setStartTime(LocalTime.of(18, 0));
        rule.setEndTime(LocalTime.of(19, 30));

        when(pricingRuleRepository.findById(30L)).thenReturn(Optional.of(rule));
        when(bookingRepository.existsUpcomingActiveBookingForPricingSlot(
                eq(1L), eq("Sân 5"), eq(LocalTime.of(18, 0)), eq(LocalTime.of(19, 30)), any(), any(), any()
        )).thenReturn(true, false);

        assertThrows(IllegalStateException.class, () -> pricingService.deletePricingRule(10L, 30L));

        pricingService.deletePricingRule(10L, 30L);
        verify(pricingRuleRepository).delete(rule);
    }
}