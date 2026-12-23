package com.sporthub.owner.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public class CreatePricingPresetRequest {

    @NotBlank(message = "Loại sân không được để trống.")
    @Pattern(regexp = "Sân 5|Sân 7|Sân 11", message = "Loại sân chỉ gồm: Sân 5, Sân 7 hoặc Sân 11.")
    private String fieldType;

    @NotNull(message = "Vui lòng nhập giá giờ thường.")
    @Min(value = 0, message = "Giá giờ thường không được âm.")
    private Integer normalPrice;

    @NotNull(message = "Vui lòng nhập giá giờ vàng.")
    @Min(value = 0, message = "Giá giờ vàng không được âm.")
    private Integer peakPrice;

    @NotNull(message = "Vui lòng nhập tỷ lệ cọc.")
    @Min(value = 0, message = "Tỷ lệ cọc từ 0 đến 100%.")
    @Max(value = 100, message = "Tỷ lệ cọc từ 0 đến 100%.")
    private Short depositPercent = 30;

    public String getFieldType() { return fieldType; }
    public void setFieldType(String fieldType) { this.fieldType = fieldType; }

    public Integer getNormalPrice() { return normalPrice; }
    public void setNormalPrice(Integer normalPrice) { this.normalPrice = normalPrice; }

    public Integer getPeakPrice() { return peakPrice; }
    public void setPeakPrice(Integer peakPrice) { this.peakPrice = peakPrice; }

    public Short getDepositPercent() { return depositPercent; }
    public void setDepositPercent(Short depositPercent) { this.depositPercent = depositPercent; }
}
