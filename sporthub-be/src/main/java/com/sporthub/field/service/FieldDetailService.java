package com.sporthub.field.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.dto.FieldDetailResponse;
import com.sporthub.field.dto.FieldScheduleResponse;
import com.sporthub.field.dto.FieldScheduleResponse.ScheduleGroup;
import com.sporthub.field.dto.FieldScheduleResponse.ScheduleSlot;
import com.sporthub.field.dto.FieldScheduleResponse.SubFieldScheduleRow;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@Service
public class FieldDetailService {

    private final FieldRepository fieldRepository;
    private final SubFieldRepository subFieldRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final BookingRepository bookingRepository;
    private final FieldService fieldService;

    public FieldDetailService(
            FieldRepository fieldRepository,
            SubFieldRepository subFieldRepository,
            PricingRuleRepository pricingRuleRepository,
            BookingRepository bookingRepository,
            FieldService fieldService
    ) {
        this.fieldRepository = fieldRepository;
        this.subFieldRepository = subFieldRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.bookingRepository = bookingRepository;
        this.fieldService = fieldService;
    }

    // ===== 1. LẤY THÔNG TIN CỤM SÂN & GIỜ MỞ CỬA (GET /api/fields/{id}) =====
    @Transactional(readOnly = true)
    public FieldDetailResponse getFieldDetail(Long fieldId) {
        Field field = fieldRepository.findByIdAndStatus(fieldId, "ACTIVE")
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy cụm sân bóng."));

        List<String> fieldTypes = fieldService.loadSortedFieldTypes(List.of(fieldId))
                .getOrDefault(fieldId, List.of());

        PricingRuleRepository.OperatingHoursRow hours = pricingRuleRepository.findOperatingHoursByFieldId(fieldId);
        String openTime = (hours == null || hours.getOpenTime() == null)
                ? null : ScheduleTimeUtils.formatTime(hours.getOpenTime());
        String closeTime = (hours == null || hours.getCloseTime() == null)
                ? null : ScheduleTimeUtils.formatTime(hours.getCloseTime());

        return new FieldDetailResponse(
                field.getId(),
                field.getName(),
                FieldService.formatFullAddress(field),
                field.getWard(),
                field.getLegacyArea(),
                field.getPhone(),
                field.getRating(),
                field.getReviewsCount(),
                field.getCoverImage(),
                field.getGoogleMapsUrl(),
                openTime,
                closeTime,
                fieldTypes
        );
    }

    // ===== 2. LẤY BẢNG LỊCH TRỐNG THEO NGÀY (GET /api/fields/{id}/schedule?date=...) =====
    @Transactional(readOnly = true)
    public FieldScheduleResponse getFieldSchedule(Long fieldId, LocalDate date) {
        if (!fieldRepository.existsByIdAndStatus(fieldId, "ACTIVE")) {
            throw new NoSuchElementException("Không tìm thấy sân bóng.");
        }

        ZonedDateTime nowVn = ScheduleTimeUtils.nowVn();
        LocalDate targetDate = date != null ? date : nowVn.toLocalDate();

        List<SubField> activeSubFields = subFieldRepository.findByFieldIdAndStatusOrderByNameAsc(fieldId, "ACTIVE");
        if (activeSubFields.isEmpty()) {
            return new FieldScheduleResponse(fieldId, targetDate.toString(), List.of());
        }

        List<PricingRule> activeRules = pricingRuleRepository.findByFieldIdAndIsActiveTrueOrderByStartTimeAsc(fieldId);
        List<Long> subFieldIds = activeSubFields.stream().map(SubField::getId).toList();

        List<Booking> activeBookings = bookingRepository.findActiveBookingsForSchedule(
                subFieldIds, targetDate, nowVn.toOffsetDateTime()
        );

        Map<String, String> occupiedMap = buildOccupiedMap(activeBookings);

        List<ScheduleGroup> groups = new ArrayList<>();
        for (String type : FieldService.FIELD_TYPE_ORDER) {
            List<SubField> typeSubFields = activeSubFields.stream()
                    .filter(sf -> type.equals(sf.getFieldType()))
                    .toList();
            List<PricingRule> typeRules = activeRules.stream()
                    .filter(rule -> type.equals(rule.getFieldType()))
                    .toList();

            if (!typeSubFields.isEmpty() && !typeRules.isEmpty()) {
                groups.add(buildScheduleGroup(type, typeSubFields, typeRules, occupiedMap, targetDate, nowVn));
            }
        }

        return new FieldScheduleResponse(fieldId, targetDate.toString(), groups);
    }

    // ===== 3. CÁC HÀM PHỤ NGẮN GỌN =====
    private Map<String, String> buildOccupiedMap(List<Booking> bookings) {
        Map<String, String> map = new HashMap<>();
        for (Booking booking : bookings) {
            String key = booking.getSubFieldId() + "|" + booking.getStartTime();
            if ("CONFIRMED".equals(booking.getStatus())) {
                map.put(key, "BOOKED");
            } else {
                map.putIfAbsent(key, "HOLDING");
            }
        }
        return map;
    }

    private ScheduleGroup buildScheduleGroup(
            String type,
            List<SubField> subFields,
            List<PricingRule> rules,
            Map<String, String> occupiedMap,
            LocalDate targetDate,
            ZonedDateTime nowVn
    ) {
        List<ScheduleSlot> slots = new ArrayList<>();
        int minPrice = rules.get(0).getPrice();
        int maxPrice = minPrice;

        for (PricingRule rule : rules) {
            slots.add(toScheduleSlot(rule));
            minPrice = Math.min(minPrice, rule.getPrice());
            maxPrice = Math.max(maxPrice, rule.getPrice());
        }

        int availableCount = 0;
        List<SubFieldScheduleRow> rows = new ArrayList<>();

        for (SubField subField : subFields) {
            List<String> statuses = new ArrayList<>();
            for (PricingRule rule : rules) {
                String status;
                if (ScheduleTimeUtils.isSlotPast(targetDate, rule.getStartTime(), nowVn)) {
                    status = "PAST";
                } else {
                    String key = subField.getId() + "|" + rule.getStartTime();
                    status = occupiedMap.getOrDefault(key, "AVAILABLE");
                }

                if ("AVAILABLE".equals(status)) {
                    availableCount++;
                }
                statuses.add(status);
            }
            rows.add(new SubFieldScheduleRow(subField.getId(), subField.getName(), subField.getFieldType(), statuses));
        }

        return new ScheduleGroup(type, minPrice, maxPrice, availableCount, slots, rows);
    }

    private ScheduleSlot toScheduleSlot(PricingRule rule) {
        int depositPercent = rule.getDepositPercent() != null ? rule.getDepositPercent().intValue() : 30;
        return new ScheduleSlot(
                rule.getId(),
                ScheduleTimeUtils.formatTime(rule.getStartTime()),
                ScheduleTimeUtils.formatTime(rule.getEndTime()),
                rule.getPrice(),
                Boolean.TRUE.equals(rule.getIsPeakHour()),
                Boolean.TRUE.equals(rule.getAllowPayLater()),
                depositPercent
        );
    }
}