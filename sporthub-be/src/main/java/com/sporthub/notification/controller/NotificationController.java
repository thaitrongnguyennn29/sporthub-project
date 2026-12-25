package com.sporthub.notification.controller;

import com.sporthub.notification.dto.NotificationItemResponse;
import com.sporthub.notification.dto.NotificationListResponse;
import com.sporthub.notification.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    // ===== 1. LẤY 30 THÔNG BÁO MỚI NHẤT & SỐ CHƯA ĐỌC =====
    @GetMapping
    public ResponseEntity<NotificationListResponse> getMyNotifications(@AuthenticationPrincipal Jwt jwt) {
        Long userId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(notificationService.getMyNotifications(userId));
    }

    // ===== 2. ĐẾM NHANH SỐ THÔNG BÁO CHƯA ĐỌC =====
    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(@AuthenticationPrincipal Jwt jwt) {
        Long userId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(Map.of("unreadCount", notificationService.getUnreadCount(userId)));
    }

    // ===== 3. ĐÁNH DẤU 1 THÔNG BÁO ĐÃ ĐỌC =====
    @PutMapping("/{id}/read")
    public ResponseEntity<NotificationItemResponse> markAsRead(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Long userId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(notificationService.markAsRead(userId, id));
    }

    // ===== 4. ĐÁNH DẤU TẤT CẢ THÔNG BÁO ĐÃ ĐỌC =====
    @PutMapping("/read-all")
    public ResponseEntity<Map<String, Object>> markAllAsRead(@AuthenticationPrincipal Jwt jwt) {
        Long userId = Long.valueOf(jwt.getSubject());
        int updatedCount = notificationService.markAllAsRead(userId);
        return ResponseEntity.ok(Map.of(
                "updatedCount", updatedCount,
                "unreadCount", 0L
        ));
    }
}