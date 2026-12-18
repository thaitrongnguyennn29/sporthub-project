package com.sporthub.payment.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class PaymentWebhookRequest {

    @NotBlank(message = "Mã giao dịch ngân hàng không được để trống.")
    @Size(max = 100, message = "Mã giao dịch tối đa 100 ký tự.")
    private String transactionRef;

    @NotNull(message = "Số tiền giao dịch không được để trống.")
    @Min(value = 1, message = "Số tiền giao dịch phải lớn hơn 0.")
    private Integer amount;

    @NotBlank(message = "Nội dung chuyển khoản không được để trống.")
    @Size(max = 500, message = "Nội dung chuyển khoản tối đa 500 ký tự.")
    private String content;

    public String getTransactionRef() { return transactionRef; }
    public void setTransactionRef(String transactionRef) { this.transactionRef = transactionRef; }

    public Integer getAmount() { return amount; }
    public void setAmount(Integer amount) { this.amount = amount; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
}