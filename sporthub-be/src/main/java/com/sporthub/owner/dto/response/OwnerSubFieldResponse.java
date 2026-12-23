package com.sporthub.owner.dto.response;

public record OwnerSubFieldResponse(
        Long id,
        Long fieldId,
        String name,
        String fieldType,
        String status
) {}
