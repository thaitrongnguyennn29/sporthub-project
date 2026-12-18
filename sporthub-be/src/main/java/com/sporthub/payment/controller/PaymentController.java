package com.sporthub.payment.controller;

import com.sporthub.payment.dto.PaymentWebhookRequest;
import com.sporthub.payment.dto.PaymentWebhookResponse;
import com.sporthub.payment.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // ===== 1. CỬA SAU NHẬN BÁO CÓ TỪ NGÂN HÀNG / POSTMAN =====
    @PostMapping("/webhook")
    public ResponseEntity<PaymentWebhookResponse> handleWebhook(
            @RequestHeader(value = "X-Webhook-Secret", required = false) String webhookSecret,
            @Valid @RequestBody PaymentWebhookRequest request
    ) {
        return ResponseEntity.ok(paymentService.processWebhook(webhookSecret, request));
    }
}