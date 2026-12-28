package com.sporthub.admin.service;

import com.sporthub.admin.dto.response.AdminOverviewResponse;
import com.sporthub.admin.dto.response.AdminUserResponse;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.payment.repository.PaymentTransactionRepository;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho AdminService (Admin xem tổng quan hệ thống, lọc và duyệt/khóa/từ chối tài khoản)
@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private FieldRepository fieldRepository;
    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private PaymentTransactionRepository paymentTransactionRepository;
    @Mock
    private NotificationService notificationService;

    private AdminService adminService;

    // Chạy trước mỗi ca test: khởi tạo AdminService thật với các kho giả (mock)
    @BeforeEach
    void setUp() {
        adminService = new AdminService(
                userRepository, fieldRepository, bookingRepository,
                paymentTransactionRepository, notificationService
        );
    }

    // Hàm phụ: tạo nhanh 1 tài khoản User giả trong RAM theo vai trò và trạng thái
    private User buildUser(Long id, String role, String status, String fullName) {
        User u = new User();
        u.setId(id);
        u.setUsername("u_" + id);
        u.setFullName(fullName);
        u.setPhone("090000000" + id);
        u.setRole(role);
        u.setStatus(status);
        return u;
    }

    // Xem tổng quan nền tảng: gom đủ các chỉ số đếm Chủ sân chờ duyệt, doanh thu QR và giao dịch bất thường
    @Test
    void getOverview_aggregatesAllPlatformMetrics() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(buildUser(1L, "ADMIN", "ACTIVE", "Admin")));
        when(userRepository.countByRoleAndStatus("FIELD_OWNER", "PENDING_APPROVAL")).thenReturn(2L);
        when(fieldRepository.countByStatus("PENDING_APPROVAL")).thenReturn(3L);
        when(userRepository.countByRole("PLAYER")).thenReturn(150L);
        when(userRepository.countByRole("FIELD_OWNER")).thenReturn(97L);
        when(fieldRepository.countByStatus("ACTIVE")).thenReturn(95L);
        when(fieldRepository.count()).thenReturn(97L);
        when(bookingRepository.countByStatus("CONFIRMED")).thenReturn(42L);
        when(paymentTransactionRepository.sumConfirmedAmount()).thenReturn(15_000_000L);
        when(paymentTransactionRepository.countAbnormalTransactions()).thenReturn(4L);

        AdminOverviewResponse res = adminService.getOverview(1L);

        assertEquals(2L, res.pendingOwnersCount());
        assertEquals(15_000_000L, res.totalQrRevenue());
        assertEquals(4L, res.abnormalTransactionsCount());
    }

    // Lấy danh sách tài khoản: ưu tiên tài khoản chờ duyệt lên trước và lọc đúng theo vai trò, trạng thái, từ khóa không dấu
    @Test
    void getUsers_prioritizesPendingApprovalAndFiltersByRoleStatusKeyword() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(buildUser(1L, "ADMIN", "ACTIVE", "Admin")));
        User activeOwner = buildUser(2L, "FIELD_OWNER", "ACTIVE", "Nguyễn A");
        User pendingOwner = buildUser(3L, "FIELD_OWNER", "PENDING_APPROVAL", "Trần Thủ Đức");
        when(userRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(activeOwner, pendingOwner));

        List<AdminUserResponse> all = adminService.getUsers(1L, "FIELD_OWNER", null, null);
        assertEquals(List.of(3L, 2L), all.stream().map(AdminUserResponse::id).toList());

        List<AdminUserResponse> filtered = adminService.getUsers(1L, "FIELD_OWNER", "PENDING_APPROVAL", "thu duc");
        assertEquals(1, filtered.size());
        assertEquals(3L, filtered.getFirst().id());
    }

    // Đổi trạng thái tài khoản: cấm tự khóa mình hoặc khóa Admin khác; duyệt Chủ sân lên ACTIVE và gửi thông báo
    @Test
    void updateUserStatus_approvesOwnerAndProtectsAdminAccounts() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(buildUser(1L, "ADMIN", "ACTIVE", "Admin 1")));
        assertThrows(IllegalArgumentException.class, () -> adminService.updateUserStatus(1L, 1L, "LOCKED"));

        when(userRepository.findById(2L)).thenReturn(Optional.of(buildUser(2L, "ADMIN", "ACTIVE", "Admin 2")));
        assertThrows(IllegalArgumentException.class, () -> adminService.updateUserStatus(1L, 2L, "LOCKED"));

        User pendingOwner = buildUser(5L, "FIELD_OWNER", "PENDING_APPROVAL", "Chủ sân mới");
        when(userRepository.findById(5L)).thenReturn(Optional.of(pendingOwner));
        when(userRepository.save(pendingOwner)).thenReturn(pendingOwner);

        AdminUserResponse approved = adminService.updateUserStatus(1L, 5L, "ACTIVE");
        assertEquals("ACTIVE", approved.status());
        verify(notificationService).notifyUser(
                eq(5L), eq("OWNER_ACCOUNT_APPROVED"), anyString(), anyString(), eq("/owner/onboarding")
        );
    }

    // Từ chối Chủ sân chờ duyệt: chặn xóa nhầm Người chơi hoặc Chủ sân đã có sân; xóa được nếu Chủ sân chờ duyệt chưa có sân
    @Test
    void rejectPendingOwner_deletesEligibleOwnerAndBlocksInvalidCases() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(buildUser(1L, "ADMIN", "ACTIVE", "Admin")));

        User activePlayer = buildUser(2L, "PLAYER", "ACTIVE", "Player");
        when(userRepository.findById(2L)).thenReturn(Optional.of(activePlayer));
        assertThrows(IllegalStateException.class, () -> adminService.rejectPendingOwner(1L, 2L));

        User pendingOwner = buildUser(3L, "FIELD_OWNER", "PENDING_APPROVAL", "Owner");
        when(userRepository.findById(3L)).thenReturn(Optional.of(pendingOwner));
        when(fieldRepository.countByOwnerId(3L)).thenReturn(1L, 0L);

        assertThrows(IllegalStateException.class, () -> adminService.rejectPendingOwner(1L, 3L));

        adminService.rejectPendingOwner(1L, 3L);
        verify(userRepository).delete(pendingOwner);
    }
}