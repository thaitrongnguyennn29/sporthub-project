package com.sporthub.admin.controller;

import com.sporthub.admin.dto.AdminOverviewResponse;
import com.sporthub.admin.dto.AdminUserResponse;
import com.sporthub.admin.dto.UpdateUserStatusRequest;
import com.sporthub.admin.dto.AdminFieldResponse;
import com.sporthub.admin.dto.AdminTransactionResponse;
import com.sporthub.admin.dto.UpdateFieldActiveRequest;
import com.sporthub.admin.service.AdminResourceService;
import com.sporthub.admin.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final AdminResourceService adminResourceService;

    public AdminController(
            AdminService adminService,
            AdminResourceService adminResourceService
    ) {
        this.adminService = adminService;
        this.adminResourceService = adminResourceService;
    }

    // ===== 1. LẤY SỐ LIỆU TỔNG QUAN NỀN TẢNG =====
    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewResponse> getOverview(@AuthenticationPrincipal Jwt jwt) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(adminService.getOverview(adminId));
    }

    // ===== 2. LẤY DANH SÁCH TÀI KHOẢN (LỌC ROLE, STATUS, TỪ KHÓA) =====
    @GetMapping("/users")
    public ResponseEntity<List<AdminUserResponse>> getUsers(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(adminService.getUsers(adminId, role, status, q));
    }

    // ===== 3. DUYỆT CHỦ SÂN HOẶC KHÓA / MỞ KHÓA TÀI KHOẢN =====
    @PutMapping("/users/{id}/status")
    public ResponseEntity<AdminUserResponse> updateUserStatus(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserStatusRequest request
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(adminService.updateUserStatus(adminId, id, request.getStatus()));
    }

    // ===== 4. LẤY DANH SÁCH TOÀN BỘ CỤM SÂN =====
    @GetMapping("/fields")
    public ResponseEntity<List<AdminFieldResponse>> getFields(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String q
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(adminResourceService.getFields(adminId, active, q));
    }

    // ===== 5. ẨN HOẶC MỞ LẠI CỤM SÂN (TỰ XÓA CACHE REDIS) =====
    @PutMapping("/fields/{id}/active")
    public ResponseEntity<AdminFieldResponse> updateFieldActive(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody UpdateFieldActiveRequest request
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(adminResourceService.updateFieldActive(adminId, id, request.getIsActive()));
    }

    // ===== 6. LẤY DANH SÁCH ĐỐI SOÁT GIAO DỊCH VIETQR =====
    @GetMapping("/transactions")
    public ResponseEntity<List<AdminTransactionResponse>> getTransactions(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(adminResourceService.getTransactions(adminId, status, q));
    }
}