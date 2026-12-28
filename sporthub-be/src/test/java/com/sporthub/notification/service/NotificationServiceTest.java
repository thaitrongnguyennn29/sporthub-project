package com.sporthub.notification.service;

import com.sporthub.notification.dto.NotificationItemResponse;
import com.sporthub.notification.dto.NotificationListResponse;
import com.sporthub.notification.entity.Notification;
import com.sporthub.notification.repository.NotificationRepository;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho NotificationService (lấy thông báo, đánh dấu đã đọc chống IDOR, cắt gọn nội dung và gửi báo cho Admin)
@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;
    @Mock
    private UserRepository userRepository;

    private NotificationService notificationService;

    // Chạy trước mỗi ca test: lắp 2 kho giả (mock) vào NotificationService thật
    @BeforeEach
    void setUp() {
        notificationService = new NotificationService(notificationRepository, userRepository);
    }

    // Lấy danh sách thông báo, đếm số chưa đọc và đánh dấu đọc tất cả cho 1 người dùng
    @Test
    void getMyNotificationsAndCounters_delegateCorrectly() {
        Notification n = new Notification();
        n.setId(1L);
        n.setUserId(7L);
        n.setType("BOOKING_CONFIRMED");
        n.setTitle("Đặt sân thành công");
        n.setMessage("Đơn đã xác nhận");
        n.setIsRead(false);

        when(notificationRepository.countByUserIdAndIsReadFalse(7L)).thenReturn(1L);
        when(notificationRepository.findTop30ByUserIdOrderByCreatedAtDesc(7L)).thenReturn(List.of(n));
        when(notificationRepository.markAllAsReadByUserId(7L)).thenReturn(1);

        NotificationListResponse list = notificationService.getMyNotifications(7L);
        assertEquals(1L, list.unreadCount());
        assertEquals(1, list.items().size());
        assertEquals(1L, notificationService.getUnreadCount(7L));
        assertEquals(1, notificationService.markAllAsRead(7L));
    }

    // Đánh dấu 1 thông báo đã đọc (false -> true) và chặn người khác đọc ké thông báo không phải của mình (chống IDOR -> 403)
    @Test
    void markAsRead_marksAsReadAndBlocksOtherUser() {
        Notification unread = new Notification();
        unread.setId(10L);
        unread.setUserId(7L);
        unread.setIsRead(false);

        when(notificationRepository.findById(10L)).thenReturn(Optional.of(unread));
        when(notificationRepository.save(unread)).thenReturn(unread);

        NotificationItemResponse res = notificationService.markAsRead(7L, 10L);
        assertTrue(res.isRead());
        verify(notificationRepository).save(unread);

        // Chống IDOR: user 8 không được đánh dấu thông báo của user 7
        assertThrows(AccessDeniedException.class, () -> notificationService.markAsRead(8L, 10L));
    }

    // Gửi thông báo cho 1 tài khoản: bỏ qua nếu userId null; tự cắt tiêu đề <= 160 ký tự và nội dung <= 500 ký tự
    @Test
    void notifyUser_skipsNullAndTruncatesLongContent() {
        notificationService.notifyUser(null, "TYPE", "Title", "Msg", null);
        verify(notificationRepository, never()).save(any());

        String longTitle = "A".repeat(200);
        String longMessage = "B".repeat(600);
        notificationService.notifyUser(7L, "TYPE", longTitle, longMessage, "   ");

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        assertEquals(160, captor.getValue().getTitle().length());
        assertEquals(500, captor.getValue().getMessage().length());
    }

    // Gửi thông báo hàng loạt cho Admin: không lưu nếu chưa có Admin ACTIVE; gọi saveAll khi có danh sách Admin ACTIVE
    @Test
    void notifyAllAdmins_savesBatchOnlyWhenActiveAdminsExist() {
        when(userRepository.findByRoleAndStatus("ADMIN", "ACTIVE")).thenReturn(List.of());
        notificationService.notifyAllAdmins("ADMIN_TX", "Title", "Msg", "/admin");
        verify(notificationRepository, never()).saveAll(any());

        User admin1 = new User();
        admin1.setId(1L);
        User admin2 = new User();
        admin2.setId(2L);
        when(userRepository.findByRoleAndStatus("ADMIN", "ACTIVE")).thenReturn(List.of(admin1, admin2));

        notificationService.notifyAllAdmins("ADMIN_TX", "Title", "Msg", "/admin");
        verify(notificationRepository).saveAll(any());
    }
}