package com.sporthub.owner.dto.response;

public record OwnerPricingRuleResponse(
        Long id,
        Long fieldId,
        String fieldType,
        String startTime,
        String endTime,
        Integer price,
        boolean isPeakHour,
        boolean allowPayLater,
        Short depositPercent,
        boolean isActive
) {}
