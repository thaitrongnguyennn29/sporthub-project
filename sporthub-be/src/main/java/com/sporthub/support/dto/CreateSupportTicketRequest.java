package com.sporthub.support.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateSupportTicketRequest(
        @NotBlank(message = "Vui lòng chọn phân loại hỗ trợ.")
        @Pattern(
                regexp = "GENERAL|OWNER_PARTNER|ADD_FIELD",
                message = "Phân loại hỗ trợ chỉ nhận GENERAL, OWNER_PARTNER hoặc ADD_FIELD."
        )
        String category,

        @NotBlank(message = "Vui lòng nhập họ và tên liên hệ.")
        @Size(min = 2, max = 150, message = "Họ và tên cần từ 2 đến 150 ký tự.")
        String senderName,

        @NotBlank(message = "Vui lòng nhập số điện thoại liên hệ.")
        @Pattern(
                regexp = "^0[0-9]{8,10}$",
                message = "Số điện thoại cần gồm 9 đến 11 chữ số và bắt đầu bằng số 0."
        )
        String senderPhone,

        @Email(message = "Email nhận phản hồi chưa đúng định dạng.")
        @Size(max = 254, message = "Email tối đa 254 ký tự.")
        String senderEmail,

        @Size(max = 160, message = "Tiêu đề yêu cầu tối đa 160 ký tự.")
        String subject,

        @NotBlank(message = "Vui lòng nhập nội dung trao đổi.")
        @Size(min = 5, max = 2000, message = "Nội dung trao đổi cần từ 5 đến 2000 ký tự.")
        String content,

        @Valid
        NewFieldInfo newField
) {
}