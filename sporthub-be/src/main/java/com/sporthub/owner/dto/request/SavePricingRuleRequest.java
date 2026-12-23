package com.sporthub.owner.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public class SavePricingRuleRequest {

    @NotBlank(message = "Loại sân không được để trống.")
    @Pattern(regexp = "Sân 5|Sân 7|Sân 11", message = "Loại sân chỉ gồm: Sân 5, Sân 7 hoặc Sân 11.")
    private String fieldType;

    @NotBlank(message = "Giờ bắt đầu không được để trống.")
    @Pattern(regexp = "^([01][0-9]|2[0-3]):[0-5][0-9]$", message = "Giờ bắt đầu phải có định dạng HH:mm.")
    private String startTime;

    @NotBlank(message = "Giờ kết thúc không được để trống.")
    @Pattern(regexp = "^([01][0-9]|2[0-3]):[0-5][0-9]$", message = "Giờ kết thúc phải có định dạng HH:mm.")
    private String endTime;

    @NotNull(message = "Giá thuê không được để trống.")
    @Min(value = 0, message = "Giá thuê không được âm.")
    private Integer price;

    @NotNull(message = "Vui lòng chọn trạng thái giờ vàng.")
    private Boolean isPeakHour = false;

    @NotNull(message = "Vui lòng chọn chính sách thanh toán sau.")
    private Boolean allowPayLater = true;

    @NotNull(message = "Tỷ lệ cọc không được để trống.")
    @Min(value = 0, message = "Tỷ lệ cọc từ 0 đến 100%.")
    @Max(value = 100, message = "Tỷ lệ cọc từ 0 đến 100%.")
    private Short depositPercent = 30;

    @NotNull(message = "Vui lòng chọn trạng thái áp dụng.")
    private Boolean isActive = true;

    public String getFieldType() { return fieldType; }
    public void setFieldType(String fieldType) { this.fieldType = fieldType; }

    public String getStartTime() { return startTime; }
    public void setStartTime(String startTime) { this.startTime = startTime; }

    public String getEndTime() { return endTime; }
    public void setEndTime(String endTime) { this.endTime = endTime; }

    public Integer getPrice() { return price; }
    public void setPrice(Integer price) { this.price = price; }

    public Boolean getIsPeakHour() { return isPeakHour; }
    public void setIsPeakHour(Boolean isPeakHour) { this.isPeakHour = isPeakHour; }

    public Boolean getAllowPayLater() { return allowPayLater; }
    public void setAllowPayLater(Boolean allowPayLater) { this.allowPayLater = allowPayLater; }

    public Short getDepositPercent() { return depositPercent; }
    public void setDepositPercent(Short depositPercent) { this.depositPercent = depositPercent; }

    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }
}
