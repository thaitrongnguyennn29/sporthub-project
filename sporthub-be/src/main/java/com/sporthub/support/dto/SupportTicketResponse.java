package com.sporthub.support.dto;

import java.time.OffsetDateTime;

public record SupportTicketResponse(
        Long id,
        Long userId,
        String senderUsername,
        String senderRole,
        String category,
        String senderName,
        String senderPhone,
        String senderEmail,
        String subject,
        String content,
        NewFieldInfo newField,
        String status,
        String adminReply,
        OffsetDateTime createdAt,
        OffsetDateTime resolvedAt
) {
}