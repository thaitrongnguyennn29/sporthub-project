package com.sporthub.admin.controller;

import com.sporthub.admin.dto.request.*;
import com.sporthub.admin.dto.response.*;
import com.sporthub.admin.service.AdminResourceService;
import com.sporthub.admin.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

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

    // ===== 3B. TỪ CHỐI HỒ SƠ ĐĂNG KÝ CHỦ SÂN ĐANG CHỜ DUYỆT =====
    @DeleteMapping("/users/{id}/reject")
    public ResponseEntity<Map<String, String>> rejectPendingOwner(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        adminService.rejectPendingOwner(adminId, id);
        return ResponseEntity.ok(Map.of("message", "Đã từ chối hồ sơ đăng ký Chủ sân."));
    }

    // ===== 4. LẤY DANH SÁCH TOÀN BỘ CỤM SÂN (LỌC STATUS: PENDING_APPROVAL / ACTIVE / HIDDEN) =====
    @GetMapping("/fields")
    public ResponseEntity<List<AdminFieldResponse>> getFields(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(adminResourceService.getFields(adminId, status, q));
    }

    // ===== 5. DUYỆT / ẨN / MỞ LẠI CỤM SÂN (TỰ XÓA CACHE REDIS) =====
    @PutMapping("/fields/{id}/status")
    public ResponseEntity<AdminFieldResponse> updateFieldStatus(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id,
            @Valid @RequestBody UpdateFieldActiveRequest request
    ) {
        Long adminId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(adminResourceService.updateFieldStatus(adminId, id, request.getStatus()));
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