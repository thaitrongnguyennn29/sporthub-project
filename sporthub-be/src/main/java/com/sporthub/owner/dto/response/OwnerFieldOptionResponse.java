package com.sporthub.owner.dto.response;

import java.math.BigDecimal;

public record OwnerFieldOptionResponse(
        Long id,
        String name,
        String streetAddress,
        String ward,
        String city,
        String legacyArea,
        String phone,
        String coverImage,
        String googleMapsUrl,
        BigDecimal rating,
        Integer reviewsCount,
        String status,
        int activeSubFields,
        int totalSubFields,
        int activePricingRules
) {}
