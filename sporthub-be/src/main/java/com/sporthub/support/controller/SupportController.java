package com.sporthub.support.controller;

import com.sporthub.support.dto.CreateSupportTicketRequest;
import com.sporthub.support.dto.ReplySupportTicketRequest;
import com.sporthub.support.dto.SupportTicketResponse;
import com.sporthub.support.service.SupportService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class SupportController {

    private final SupportService supportService;

    public SupportController(SupportService supportService) {
        this.supportService = supportService;
    }

    // ===== 1. GỬI YÊU CẦU HỖ TRỢ (CÔNG KHAI HOẶC ĐÃ ĐĂNG NHẬP KÈM JWT) =====
    @PostMapping("/api/support")
    public ResponseEntity<SupportTicketResponse> createTicket(
            @Valid @RequestBody CreateSupportTicketRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = jwt != null ? Long.valueOf(jwt.getSubject()) : null;
        SupportTicketResponse created = supportService.createTicket(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // ===== 2. ADMIN LẤY DANH SÁCH YÊU CẦU HỖ TRỢ (LỌC TRẠNG THÁI, PHÂN LOẠI, TỪ KHÓA) =====
    @GetMapping("/api/admin/support")
    public ResponseEntity<List<SupportTicketResponse>> getAdminTickets(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(supportService.getAdminTickets(adminId, status, category, q));
    }

    // ===== 3. ADMIN GỬI PHẢN HỒI & ĐÁNH DẤU ĐÃ XỬ LÝ =====
    @PutMapping("/api/admin/support/{id}/reply")
    public ResponseEntity<SupportTicketResponse> replyTicket(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody ReplySupportTicketRequest request
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(supportService.replyTicket(adminId, id, request));
    }

    // ===== 4. ADMIN DUYỆT CẤP SÂN MỚI TỪ PHIẾU YÊU CẦU MỞ THÊM SÂN =====
    @PostMapping("/api/admin/support/{id}/approve-field")
    public ResponseEntity<SupportTicketResponse> approveNewField(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(supportService.approveNewField(adminId, id));
    }
}