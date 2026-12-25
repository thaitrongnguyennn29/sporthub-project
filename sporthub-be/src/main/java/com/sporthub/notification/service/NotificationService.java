package com.sporthub.notification.service;

import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.notification.dto.NotificationItemResponse;
import com.sporthub.notification.dto.NotificationListResponse;
import com.sporthub.notification.entity.Notification;
import com.sporthub.notification.repository.NotificationRepository;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class NotificationService {

    private static final int MAX_TITLE_LENGTH = 160;
    private static final int MAX_MESSAGE_LENGTH = 500;
    private static final int MAX_URL_LENGTH = 255;

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    // ===== 1. LẤY DANH SÁCH 30 THÔNG BÁO MỚI NHẤT & SỐ CHƯA ĐỌC =====
    @Transactional(readOnly = true)
    public NotificationListResponse getMyNotifications(Long userId) {
        long unreadCount = notificationRepository.countByUserIdAndIsReadFalse(userId);
        List<NotificationItemResponse> items = notificationRepository
                .findTop30ByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
        return new NotificationListResponse(unreadCount, items);
    }

    // ===== 2. ĐẾM NHANH SỐ THÔNG BÁO CHƯA ĐỌC (PHỤC VỤ POLLING CHUÔNG) =====
    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    // ===== 3. ĐÁNH DẤU 1 THÔNG BÁO ĐÃ ĐỌC (CHỐNG IDOR) =====
    @Transactional
    public NotificationItemResponse markAsRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy thông báo."));
        if (!Objects.equals(notification.getUserId(), userId)) {
            throw new AccessDeniedException("Bạn không có quyền thao tác trên thông báo này.");
        }

        if (!Boolean.TRUE.equals(notification.getIsRead())) {
            notification.setIsRead(true);
            notification = notificationRepository.save(notification);
        }
        return toResponse(notification);
    }

    // ===== 4. ĐÁNH DẤU TẤT CẢ THÔNG BÁO CỦA TÀI KHOẢN HIỆN TẠI ĐÃ ĐỌC =====
    @Transactional
    public int markAllAsRead(Long userId) {
        return notificationRepository.markAllAsReadByUserId(userId);
    }

    // ===== 5. HÀM NỘI BỘ TẠO THÔNG BÁO CHO 1 TÀI KHOẢN HOẶC TOÀN BỘ ADMIN ACTIVE =====
    @Transactional
    public void notifyUser(Long userId, String type, String title, String message, String targetUrl) {
        if (userId == null) {
            return;
        }
        Notification notification = buildNotification(
                userId, type, title, message, targetUrl, ScheduleTimeUtils.nowVn().toOffsetDateTime()
        );
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyAllAdmins(String type, String title, String message, String targetUrl) {
        List<User> activeAdmins = userRepository.findByRoleAndStatus("ADMIN", "ACTIVE");
        if (activeAdmins.isEmpty()) {
            return;
        }

        OffsetDateTime now = ScheduleTimeUtils.nowVn().toOffsetDateTime();
        List<Notification> batch = new ArrayList<>(activeAdmins.size());
        for (User admin : activeAdmins) {
            batch.add(buildNotification(admin.getId(), type, title, message, targetUrl, now));
        }
        notificationRepository.saveAll(batch);
    }

    // ===== 6. HÀM PHỤ =====
    private Notification buildNotification(
            Long userId,
            String type,
            String title,
            String message,
            String targetUrl,
            OffsetDateTime createdAt
    ) {
        Notification n = new Notification();
        n.setUserId(userId);
        n.setType(type);
        n.setTitle(truncate(title, MAX_TITLE_LENGTH));
        n.setMessage(truncate(message, MAX_MESSAGE_LENGTH));
        n.setTargetUrl(truncate(ScheduleTimeUtils.trimToNull(targetUrl), MAX_URL_LENGTH));
        n.setIsRead(false);
        n.setCreatedAt(createdAt);
        return n;
    }

    private NotificationItemResponse toResponse(Notification n) {
        return new NotificationItemResponse(
                n.getId(),
                n.getType(),
                n.getTitle(),
                n.getMessage(),
                n.getTargetUrl(),
                Boolean.TRUE.equals(n.getIsRead()),
                n.getCreatedAt()
        );
    }

    private String truncate(String value, int maxLength) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.length() <= maxLength ? trimmed : trimmed.substring(0, maxLength);
    }
}