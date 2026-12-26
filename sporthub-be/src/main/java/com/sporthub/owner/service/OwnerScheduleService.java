package com.sporthub.owner.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldService;
import com.sporthub.owner.dto.response.OwnerBookingResponse;
import com.sporthub.owner.dto.response.OwnerScheduleResponse;
import com.sporthub.owner.dto.response.OwnerScheduleResponse.OwnerScheduleCell;
import com.sporthub.owner.dto.response.OwnerScheduleResponse.OwnerScheduleGroup;
import com.sporthub.owner.dto.response.OwnerScheduleResponse.OwnerScheduleSlot;
import com.sporthub.owner.dto.response.OwnerScheduleResponse.OwnerSubFieldRow;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class OwnerScheduleService {

    private final OwnerAccessService ownerAccessService;
    private final SubFieldRepository subFieldRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final BookingRepository bookingRepository;

    public OwnerScheduleService(
            OwnerAccessService ownerAccessService,
            SubFieldRepository subFieldRepository,
            PricingRuleRepository pricingRuleRepository,
            BookingRepository bookingRepository
    ) {
        this.ownerAccessService = ownerAccessService;
        this.subFieldRepository = subFieldRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.bookingRepository = bookingRepository;
    }

    // ===== 1. DỰNG LƯỚI LỊCH VẬN HÀNH THEO NGÀY CHO 1 CƠ SỞ (BAO GỒM CẢ SÂN BẢO TRÌ) =====
    @Transactional(readOnly = true)
    public OwnerScheduleResponse getSchedule(Long ownerId, Long fieldId, LocalDate date) {
        ownerAccessService.verifyActiveOwner(ownerId);
        ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);

        ZonedDateTime nowVn = ScheduleTimeUtils.nowVn();
        LocalDate targetDate = date != null ? date : nowVn.toLocalDate();

        List<SubField> allSubFields = subFieldRepository.findByFieldIdAndStatusNotOrderByNameAsc(fieldId, "DELETED");
        if (allSubFields.isEmpty()) {
            return new OwnerScheduleResponse(fieldId, targetDate.toString(), List.of());
        }

        List<PricingRule> activeRules = pricingRuleRepository
                .findByFieldIdAndIsActiveTrueOrderByStartTimeAsc(fieldId);
        if (activeRules.isEmpty()) {
            return new OwnerScheduleResponse(fieldId, targetDate.toString(), List.of());
        }

        List<Long> subFieldIds = allSubFields.stream().map(SubField::getId).toList();
        OffsetDateTime now = nowVn.toOffsetDateTime();
        Map<String, Booking> occupiedMap = new HashMap<>();
        for (Booking booking : bookingRepository.findActiveBookingsForSchedule(subFieldIds, targetDate, now)) {
            String key = booking.getSubFieldId() + "|" + ScheduleTimeUtils.formatTime(booking.getStartTime());
            if ("CONFIRMED".equals(booking.getStatus())) {
                occupiedMap.put(key, booking);
            } else {
                occupiedMap.putIfAbsent(key, booking);
            }
        }

        List<OwnerScheduleGroup> groups = new ArrayList<>();
        for (String type : FieldService.FIELD_TYPE_ORDER) {
            List<SubField> typeSubFields = allSubFields.stream().filter(sf -> type.equals(sf.getFieldType())).toList();
            List<PricingRule> typeRules = activeRules.stream().filter(r -> type.equals(r.getFieldType())).toList();
            if (typeSubFields.isEmpty() || typeRules.isEmpty()) {
                continue;
            }
            groups.add(buildGroup(fieldId, type, typeSubFields, typeRules, occupiedMap, targetDate, nowVn, now));
        }

        return new OwnerScheduleResponse(fieldId, targetDate.toString(), groups);
    }

    // ===== 2. DỰNG TỪNG NHÓM LOẠI SÂN (SÂN 5 / SÂN 7 / SÂN 11) =====
    private OwnerScheduleGroup buildGroup(
            Long fieldId,
            String type,
            List<SubField> subFields,
            List<PricingRule> rules,
            Map<String, Booking> occupiedMap,
            LocalDate targetDate,
            ZonedDateTime nowVn,
            OffsetDateTime now
    ) {
        int minPrice = Integer.MAX_VALUE;
        int maxPrice = 0;
        List<OwnerScheduleSlot> slots = new ArrayList<>();
        for (PricingRule rule : rules) {
            int price = rule.getPrice() == null ? 0 : rule.getPrice();
            minPrice = Math.min(minPrice, price);
            maxPrice = Math.max(maxPrice, price);
            slots.add(new OwnerScheduleSlot(
                    rule.getId(),
                    ScheduleTimeUtils.formatTime(rule.getStartTime()),
                    ScheduleTimeUtils.formatTime(rule.getEndTime()),
                    price,
                    Boolean.TRUE.equals(rule.getIsPeakHour()),
                    Boolean.TRUE.equals(rule.getAllowPayLater()),
                    rule.getDepositPercent() == null ? 30 : rule.getDepositPercent().intValue()
            ));
        }

        int availableCount = 0;
        int bookedCount = 0;
        int unpaidCount = 0;
        List<OwnerSubFieldRow> rows = new ArrayList<>();

        for (SubField sf : subFields) {
            List<OwnerScheduleCell> cells = new ArrayList<>();
            for (PricingRule rule : rules) {
                String key = sf.getId() + "|" + ScheduleTimeUtils.formatTime(rule.getStartTime());
                OwnerScheduleCell cell = resolveScheduleCell(
                        fieldId, sf, rule, occupiedMap.get(key), targetDate, nowVn, now
                );
                cells.add(cell);

                if ("AVAILABLE".equals(cell.state())) {
                    availableCount++;
                } else if ("BOOKED_PAID".equals(cell.state())) {
                    bookedCount++;
                } else if ("BOOKED_UNPAID".equals(cell.state())) {
                    bookedCount++;
                    unpaidCount++;
                }
            }
            rows.add(new OwnerSubFieldRow(sf.getId(), sf.getName(), sf.getFieldType(), sf.getStatus(), cells));
        }

        return new OwnerScheduleGroup(
                type, availableCount, bookedCount, unpaidCount,
                minPrice == Integer.MAX_VALUE ? 0 : minPrice, maxPrice, slots, rows
        );
    }

    // ===== 3. XÁC ĐỊNH TRẠNG THÁI 1 Ô LỊCH THEO THỨ TỰ ƯU TIÊN =====
    private OwnerScheduleCell resolveScheduleCell(
            Long fieldId,
            SubField sf,
            PricingRule rule,
            Booking booking,
            LocalDate targetDate,
            ZonedDateTime nowVn,
            OffsetDateTime now
    ) {
        if (booking != null) {
            OwnerBookingResponse dto = OwnerBookingService.toResponse(booking, fieldId, sf, now);
            if (!"CONFIRMED".equals(booking.getStatus())) {
                return new OwnerScheduleCell("HOLDING", dto);
            }
            String paidState = "PAID".equals(booking.getPaymentStatus()) ? "BOOKED_PAID" : "BOOKED_UNPAID";
            return new OwnerScheduleCell(paidState, dto);
        }
        if (!"ACTIVE".equals(sf.getStatus())) {
            return new OwnerScheduleCell("MAINTENANCE", null);
        }
        if (ScheduleTimeUtils.isSlotPast(targetDate, rule.getStartTime(), nowVn)) {
            return new OwnerScheduleCell("PAST", null);
        }
        return new OwnerScheduleCell("AVAILABLE", null);
    }
}