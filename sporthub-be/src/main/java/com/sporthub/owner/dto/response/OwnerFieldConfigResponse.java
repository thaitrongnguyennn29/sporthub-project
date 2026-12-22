package com.sporthub.owner.dto.response;

import java.util.List;

public record OwnerFieldConfigResponse(
        OwnerFieldOptionResponse field,
        List<OwnerSubFieldResponse> subFields,
        List<OwnerPricingRuleResponse> pricingRules
) {}
