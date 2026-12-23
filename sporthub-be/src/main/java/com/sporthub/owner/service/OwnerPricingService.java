package com.sporthub.owner.service;

import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.owner.dto.request.CreatePricingPresetRequest;
import com.sporthub.owner.dto.request.SavePricingRuleRequest;
import com.sporthub.owner.dto.response.OwnerPricingRuleResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Set;

@Service
public class OwnerPricingService {

    private static final LocalTime MIN_OPEN_TIME = LocalTime.of(5, 0);
    private static final LocalTime MAX_CLOSE_TIME = LocalTime.of(23, 30);
    private static final Set<Long> ALLOWED_DURATION_MINUTES = Set.of(60L, 90L, 120L);

    private final OwnerAccessService ownerAccessService;
    private final PricingRuleRepository pricingRuleRepository;
    private final BookingRepository bookingRepository;

    public OwnerPricingService(
            OwnerAccessService ownerAccessService,
            PricingRuleRepository pricingRuleRepository,
            BookingRepository bookingRepository
    ) {
        this.ownerAccessService = ownerAccessService;
        this.pricingRuleRepository = pricingRuleRepository;
        this.bookingRepository = bookingRepository;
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

        String nextFieldType = request.getFieldType().trim();
        boolean nextIsActive = Boolean.TRUE.equals(request.getIsActive());
        boolean slotChanged = !nextFieldType.equals(rule.getFieldType())
                || !startTime.equals(rule.getStartTime())
                || !endTime.equals(rule.getEndTime());
        boolean turningOff = Boolean.TRUE.equals(rule.getIsActive()) && !nextIsActive;

        if ((slotChanged || turningOff) && hasUpcomingActiveBooking(rule)) {
            throw new IllegalStateException(
                    "Khung giờ này đang có đơn đặt chưa đá, không thể đổi giờ, đổi loại sân hoặc tạm tắt."
            );
        }

        applyPricingRule(rule, request, startTime, endTime);
        PricingRule saved = pricingRuleRepository.save(rule);
        return toResponse(saved);
    }

    // ===== 3. XÓA KHUNG GIÁ (CHẶN NẾU CÒN ĐƠN SẮP ĐÁ ĐÚNG KHUNG GIỜ ĐÓ) =====
    @Transactional
    public void deletePricingRule(Long ownerId, Long ruleId) {
        ownerAccessService.verifyActiveOwner(ownerId);

        PricingRule rule = pricingRuleRepository.findById(ruleId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy khung giá."));
        ownerAccessService.getOwnedFieldOrThrow(ownerId, rule.getFieldId());

        if (hasUpcomingActiveBooking(rule)) {
            throw new IllegalStateException(
                    "Khung giờ này đang có đơn đặt chưa đá, không thể xóa."
            );
        }

        pricingRuleRepository.delete(rule);
    }

    // ===== 4. KHỞI TẠO NHANH 11 CA CHUẨN 90 PHÚT (05:30 - 22:00) =====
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
        return savedList.stream().map(OwnerPricingService::toResponse).toList();
    }

    // ===== 5. HÀM PHỤ TRỢ & CHUYỂN DTO =====
    private boolean hasUpcomingActiveBooking(PricingRule rule) {
        ZonedDateTime nowVn = ScheduleTimeUtils.nowVn();
        return bookingRepository.existsUpcomingActiveBookingForPricingSlot(
                rule.getFieldId(),
                rule.getFieldType(),
                rule.getStartTime(),
                rule.getEndTime(),
                nowVn.toLocalDate(),
                nowVn.toLocalTime(),
                nowVn.toOffsetDateTime()
        );
    }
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
        if (startTime.isBefore(MIN_OPEN_TIME) || endTime.isAfter(MAX_CLOSE_TIME)) {
            throw new IllegalArgumentException("Khung giờ hoạt động hợp lệ nằm trong khoảng 05:00 đến 23:30.");
        }
        long durationMinutes = Duration.between(startTime, endTime).toMinutes();
        if (!ALLOWED_DURATION_MINUTES.contains(durationMinutes)) {
            throw new IllegalArgumentException("Thời lượng mỗi ca chỉ hỗ trợ 60, 90 hoặc 120 phút.");
        }
        if (Boolean.TRUE.equals(request.getIsPeakHour()) && Boolean.TRUE.equals(request.getAllowPayLater())) {
            throw new IllegalArgumentException("Khung giờ vàng bắt buộc không cho phép thanh toán sau tại sân.");
        }

        boolean isRequestActive = Boolean.TRUE.equals(request.getIsActive());
        String fieldType = request.getFieldType().trim();
        for (PricingRule existing : pricingRuleRepository.findByFieldIdOrderByFieldTypeAscStartTimeAsc(fieldId)) {
            if (Objects.equals(existing.getId(), excludeRuleId) || !fieldType.equals(existing.getFieldType())) {
                continue;
            }
            if (startTime.equals(existing.getStartTime()) && endTime.equals(existing.getEndTime())) {
                throw new IllegalStateException(
                        "Khung giờ " + ScheduleTimeUtils.formatTime(startTime) + " - "
                                + ScheduleTimeUtils.formatTime(endTime) + " đã tồn tại."
                );
            }
            // Chỉ kiểm tra chồng lấn giữa các ca đang bật (ca tạm tắt không chặn tạo ca mới)
            if (isRequestActive
                    && Boolean.TRUE.equals(existing.getIsActive())
                    && startTime.isBefore(existing.getEndTime())
                    && existing.getStartTime().isBefore(endTime)) {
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