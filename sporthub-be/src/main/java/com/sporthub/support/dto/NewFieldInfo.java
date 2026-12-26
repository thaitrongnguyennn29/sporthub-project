package com.sporthub.support.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record NewFieldInfo(
        @NotBlank(message = "Vui lòng nhập tên sân mới.")
        @Size(min = 3, max = 150, message = "Tên sân cần từ 3 đến 150 ký tự.")
        String name,

        @NotBlank(message = "Vui lòng nhập số điện thoại hotline của sân.")
        @Pattern(
                regexp = "^0[0-9]{8,10}$",
                message = "Số điện thoại hotline gồm 9 đến 11 chữ số và bắt đầu bằng số 0."
        )
        String phone,

        @NotBlank(message = "Vui lòng nhập địa chỉ số nhà và tên đường.")
        @Size(max = 200, message = "Địa chỉ đường tối đa 200 ký tự.")
        String streetAddress,

        @NotBlank(message = "Vui lòng chọn hoặc nhập Phường/Xã.")
        @Size(max = 100, message = "Phường/Xã tối đa 100 ký tự.")
        String ward,

        @Size(max = 100, message = "Khu vực cũ tối đa 100 ký tự.")
        String legacyArea
) {
}