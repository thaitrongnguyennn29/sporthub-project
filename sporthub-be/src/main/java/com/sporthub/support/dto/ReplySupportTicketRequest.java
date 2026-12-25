package com.sporthub.support.dto;

import jakarta.validation.constraints.Size;

public record ReplySupportTicketRequest(
        @Size(max = 2000, message = "Nội dung phản hồi tối đa 2000 ký tự.")
        String adminReply
) {
}