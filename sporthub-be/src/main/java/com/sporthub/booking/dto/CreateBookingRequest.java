package com.sporthub.booking.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class CreateBookingRequest {

    @NotNull(message = "Vui lòng chọn sân con.")
    private Long subFieldId;

    @NotNull(message = "Vui lòng chọn khung giờ.")
    private Long pricingRuleId;

    @NotNull(message = "Vui lòng chọn ngày thi đấu.")
    private LocalDate bookingDate;

    @NotBlank(message = "Họ và tên không được để trống.")
    @Size(min = 2, max = 150, message = "Họ và tên từ 2 đến 150 ký tự.")
    private String customerName;

    @NotBlank(message = "Số điện thoại không được để trống.")
    @Pattern(regexp = "^0[35789][0-9]{8}$", message = "Số điện thoại không hợp lệ (gồm 10 chữ số, vd: 0912345678).")
    private String customerPhone;

    @Email(message = "Email không hợp lệ.")
    @Size(max = 254, message = "Email tối đa 254 ký tự.")
    private String customerEmail;

    @Size(max = 500, message = "Ghi chú tối đa 500 ký tự.")
    private String note;

    public Long getSubFieldId() { return subFieldId; }
    public void setSubFieldId(Long subFieldId) { this.subFieldId = subFieldId; }

    public Long getPricingRuleId() { return pricingRuleId; }
    public void setPricingRuleId(Long pricingRuleId) { this.pricingRuleId = pricingRuleId; }

    public LocalDate getBookingDate() { return bookingDate; }
    public void setBookingDate(LocalDate bookingDate) { this.bookingDate = bookingDate; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public String getCustomerPhone() { return customerPhone; }
    public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }

    public String getCustomerEmail() { return customerEmail; }
    public void setCustomerEmail(String customerEmail) { this.customerEmail = customerEmail; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}