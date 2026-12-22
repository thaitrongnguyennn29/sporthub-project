package com.sporthub.owner.service;

import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.service.FieldCacheService;
import com.sporthub.owner.dto.request.CreatePricingPresetRequest;
import com.sporthub.owner.dto.request.SavePricingRuleRequest;
import com.sporthub.owner.dto.response.OwnerPricingRuleResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class OwnerPricingService {

    private final OwnerAccessService ownerAccessService;
    private final PricingRuleRepository pricingRuleRepository;
    private final FieldCacheService fieldCacheService;

    public OwnerPricingService(
            OwnerAccessService ownerAccessService,
            PricingRuleRepository pricingRuleRepository,
            FieldCacheService fieldCacheService
    ) {
        this.ownerAccessService = ownerAccessService;
        this.pricingRuleRepository = pricingRuleRepository;
        this.fieldCacheService = fieldCacheService;
    }

    // ===== 1. THÊM LẺ 1 KHUNG GIÁ =====
    @Transactional
    public OwnerPricingRuleResponse createPricingRule(
            Long ownerId,
            Long fieldId,
            SavePricingRuleRequest request
    ) {
        ownerAccessService.verifyActiveOwner(ownerId);
        ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);

        LocalTime startTime = ScheduleTimeUtils.parseTime(request.getStartTime());
        LocalTime endTime = ScheduleTimeUtils.parseTime(request.getEndTime());
        validatePricingRule(fieldId, null, request, startTime, endTime);

        PricingRule rule = new PricingRule();
        rule.setFieldId(fieldId);
        applyPricingRule(rule, request, startTime, endTime);

        PricingRule saved = pricingRuleRepository.save(rule);
        fieldCacheService.evictAll();
        return toResponse(saved);
    }

    // ===== 2. SỬA LẺ 1 KHUNG GIÁ =====
    @Transactional
    public OwnerPricingRuleResponse updatePricingRule(
            Long ownerId,
            Long ruleId,
            SavePricingRuleRequest request
    ) {
        ownerAccessService.verifyActiveOwner(ownerId);

        PricingRule rule = pricingRuleRepository.findById(ruleId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy khung giá."));
        ownerAccessService.getOwnedFieldOrThrow(ownerId, rule.getFieldId());

        LocalTime startTime = ScheduleTimeUtils.parseTime(request.getStartTime());
        LocalTime endTime = ScheduleTimeUtils.parseTime(request.getEndTime());
        validatePricingRule(rule.getFieldId(), rule.getId(), request, startTime, endTime);

        applyPricingRule(rule, request, startTime, endTime);
        PricingRule saved = pricingRuleRepository.save(rule);
        fieldCacheService.evictAll();
        return toResponse(saved);
    }

    // ===== 3. KHỞI TẠO NHANH 11 CA CHUẨN 90 PHÚT (05:30 - 22:00) =====
    @Transactional
    public List<OwnerPricingRuleResponse> createPricingPreset(
            Long ownerId,
            Long fieldId,
            CreatePricingPresetRequest request
    ) {
        ownerAccessService.verifyActiveOwner(ownerId);
        ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);

        String fieldType = request.getFieldType().trim();
        if (pricingRuleRepository.existsByFieldIdAndFieldType(fieldId, fieldType)) {
            throw new IllegalStateException("Loại sân " + fieldType + " đã có khung giá, không thể tạo bộ mẫu.");
        }

        int duration = 90;
        LocalTime cursor = LocalTime.of(5, 30);
        LocalTime closeTime = LocalTime.of(22, 0);
        LocalTime peakStart = LocalTime.of(17, 30);

        List<PricingRule> toSave = new ArrayList<>();
        while (!cursor.plusMinutes(duration).isAfter(closeTime)) {
            LocalTime end = cursor.plusMinutes(duration);
            boolean isPeak = !cursor.isBefore(peakStart);

            PricingRule rule = new PricingRule();
            rule.setFieldId(fieldId);
            rule.setFieldType(fieldType);
            rule.setStartTime(cursor);
            rule.setEndTime(end);
            rule.setPrice(isPeak ? request.getPeakPrice() : request.getNormalPrice());
            rule.setIsPeakHour(isPeak);
            rule.setAllowPayLater(!isPeak);
            rule.setDepositPercent(request.getDepositPercent());
            rule.setIsActive(true);
            toSave.add(rule);

            cursor = end;
        }

        List<PricingRule> savedList = pricingRuleRepository.saveAll(toSave);
        fieldCacheService.evictAll();
        return savedList.stream().map(OwnerPricingService::toResponse).toList();
    }

    // ===== 4. HÀM PHỤ TRỢ & CHUYỂN DTO =====
    private void validatePricingRule(
            Long fieldId,
            Long excludeRuleId,
            SavePricingRuleRequest request,
            LocalTime startTime,
            LocalTime endTime
    ) {
        if (!endTime.isAfter(startTime)) {
            throw new IllegalArgumentException("Giờ kết thúc phải sau giờ bắt đầu.");
        }
        if (Boolean.TRUE.equals(request.getIsPeakHour()) && Boolean.TRUE.equals(request.getAllowPayLater())) {
            throw new IllegalArgumentException("Khung giờ vàng bắt buộc không cho phép thanh toán sau tại sân.");
        }

        String fieldType = request.getFieldType().trim();
        for (PricingRule existing : pricingRuleRepository.findByFieldIdOrderByFieldTypeAscStartTimeAsc(fieldId)) {
            if (Objects.equals(existing.getId(), excludeRuleId) || !fieldType.equals(existing.getFieldType())) {
                continue;
            }
            if (startTime.isBefore(existing.getEndTime()) && existing.getStartTime().isBefore(endTime)) {
                throw new IllegalStateException(
                        "Khung giờ bị trùng hoặc chồng lấn với ca "
                                + ScheduleTimeUtils.formatTime(existing.getStartTime()) + " - "
                                + ScheduleTimeUtils.formatTime(existing.getEndTime()) + "."
                );
            }
        }
    }

    private void applyPricingRule(
            PricingRule rule,
            SavePricingRuleRequest request,
            LocalTime startTime,
            LocalTime endTime
    ) {
        rule.setFieldType(request.getFieldType().trim());
        rule.setStartTime(startTime);
        rule.setEndTime(endTime);
        rule.setPrice(request.getPrice());
        rule.setIsPeakHour(Boolean.TRUE.equals(request.getIsPeakHour()));
        rule.setAllowPayLater(Boolean.TRUE.equals(request.getAllowPayLater()));
        rule.setDepositPercent(request.getDepositPercent());
        rule.setIsActive(Boolean.TRUE.equals(request.getIsActive()));
    }

    static OwnerPricingRuleResponse toResponse(PricingRule rule) {
        return new OwnerPricingRuleResponse(
                rule.getId(),
                rule.getFieldId(),
                rule.getFieldType(),
                ScheduleTimeUtils.formatTime(rule.getStartTime()),
                ScheduleTimeUtils.formatTime(rule.getEndTime()),
                rule.getPrice(),
                Boolean.TRUE.equals(rule.getIsPeakHour()),
                Boolean.TRUE.equals(rule.getAllowPayLater()),
                rule.getDepositPercent(),
                Boolean.TRUE.equals(rule.getIsActive())
        );
    }
}