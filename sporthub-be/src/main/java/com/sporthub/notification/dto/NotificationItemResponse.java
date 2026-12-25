package com.sporthub.notification.dto;

import java.time.OffsetDateTime;

public record NotificationItemResponse(
        Long id,
        String type,
        String title,
        String message,
        String targetUrl,
        boolean isRead,
        OffsetDateTime createdAt
) {}