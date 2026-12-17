package com.sporthub.booking.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public class ConfirmBookingRequest {

    @NotBlank(message = "Vui lòng chọn phương thức thanh toán.")
    @Pattern(
            regexp = "PAY_LATER|QR_DEPOSIT|QR_FULL",
            message = "Phương thức thanh toán chỉ nhận PAY_LATER, QR_DEPOSIT hoặc QR_FULL."
    )
    private String paymentMethod;

    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
}