package com.sporthub.owner.dto.response;

import java.util.List;

public record OwnerScheduleResponse(
        Long fieldId,
        String date,
        List<OwnerScheduleGroup> groups
) {
    public record OwnerScheduleGroup(
            String type,
            int availableCount,
            int bookedCount,
            int unpaidCount,
            int minPrice,
            int maxPrice,
            List<OwnerScheduleSlot> slots,
            List<OwnerSubFieldRow> subFields
    ) {}

    public record OwnerScheduleSlot(
            Long id,
            String startTime,
            String endTime,
            int price,
            boolean isPeakHour,
            boolean allowPayLater,
            int depositPercent
    ) {}

    public record OwnerSubFieldRow(
            Long id,
            String name,
            String fieldType,
            String status,
            List<OwnerScheduleCell> cells
    ) {}

    public record OwnerScheduleCell(
            String state,
            OwnerBookingResponse booking
    ) {}
}
