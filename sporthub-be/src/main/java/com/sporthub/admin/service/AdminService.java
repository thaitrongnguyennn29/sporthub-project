package com.sporthub.admin.service;

import com.sporthub.admin.dto.response.AdminOverviewResponse;
import com.sporthub.admin.dto.response.AdminUserResponse;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.TextNormalizer;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.payment.repository.PaymentTransactionRepository;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final FieldRepository fieldRepository;
    private final BookingRepository bookingRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final NotificationService notificationService;

    public AdminService(
            UserRepository userRepository,
            FieldRepository fieldRepository,
            BookingRepository bookingRepository,
            PaymentTransactionRepository paymentTransactionRepository,
            NotificationService notificationService
    ) {
        this.userRepository = userRepository;
        this.fieldRepository = fieldRepository;
        this.bookingRepository = bookingRepository;
        this.paymentTransactionRepository = paymentTransactionRepository;
        this.notificationService = notificationService;
    }

    // ===== 1. TỔNG QUAN SỐ LIỆU TOÀN NỀN TẢNG =====
    @Transactional(readOnly = true)
    public AdminOverviewResponse getOverview(Long adminId) {
        verifyActiveAdmin(adminId);

        long pendingOwners = userRepository.countByRoleAndStatus("FIELD_OWNER", "PENDING_APPROVAL");
        long pendingFields = fieldRepository.countByStatus("PENDING_APPROVAL");
        long totalPlayers = userRepository.countByRole("PLAYER");
        long totalOwners = userRepository.countByRole("FIELD_OWNER");
        long activeFields = fieldRepository.countByStatus("ACTIVE");
        long totalFields = fieldRepository.count();
        long confirmedBookings = bookingRepository.countByStatus("CONFIRMED");
        long totalQrRevenue = paymentTransactionRepository.sumConfirmedAmount();
        long abnormalTransactions = paymentTransactionRepository.countByStatusNot("CONFIRMED");

        return new AdminOverviewResponse(
                pendingOwners,
                pendingFields,
                totalPlayers,
                totalOwners,
                activeFields,
                totalFields,
                confirmedBookings,
                totalQrRevenue,
                abnormalTransactions
        );
    }

    // ===== 2. LẤY DANH SÁCH TÀI KHOẢN (ƯU TIÊN CHỜ DUYỆT LÊN ĐẦU) =====
    @Transactional(readOnly = true)
    public List<AdminUserResponse> getUsers(Long adminId, String role, String status, String q) {
        verifyActiveAdmin(adminId);

        String roleFilter = role == null ? "" : role.trim().toUpperCase();
        String statusFilter = status == null ? "" : status.trim().toUpperCase();
        String keyword = TextNormalizer.normalize(q);

        List<AdminUserResponse> pendingList = new ArrayList<>();
        List<AdminUserResponse> otherList = new ArrayList<>();

        for (User user : userRepository.findAllByOrderByCreatedAtDesc()) {
            if (!roleFilter.isEmpty() && !roleFilter.equals(user.getRole())) {
                continue;
            }
            if (!statusFilter.isEmpty() && !statusFilter.equals(user.getStatus())) {
                continue;
            }
            if (!keyword.isEmpty() && !matchesUserKeyword(user, keyword)) {
                continue;
            }

            AdminUserResponse dto = toUserResponse(user);
            if ("PENDING_APPROVAL".equals(user.getStatus())) {
                pendingList.add(dto);
            } else {
                otherList.add(dto);
            }
        }

        pendingList.addAll(otherList);
        return pendingList;
    }

    // ===== 3. PHÊ DUYỆT / KHÓA / MỞ KHÓA TÀI KHOẢN =====
    @Transactional
    public AdminUserResponse updateUserStatus(Long adminId, Long targetUserId, String newStatus) {
        verifyActiveAdmin(adminId);

        if (Objects.equals(adminId, targetUserId)) {
            throw new IllegalArgumentException("Không thể tự thay đổi trạng thái tài khoản của chính mình.");
        }

        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy tài khoản."));

        if ("ADMIN".equals(target.getRole())) {
            throw new IllegalArgumentException("Không thể khóa hoặc thay đổi trạng thái tài khoản Quản trị viên.");
        }

        String previousStatus = target.getStatus();
        target.setStatus(newStatus);
        User saved = userRepository.save(target);

        if ("FIELD_OWNER".equals(saved.getRole())
                && "PENDING_APPROVAL".equals(previousStatus)
                && "ACTIVE".equals(newStatus)) {
            notificationService.notifyUser(
                    saved.getId(),
                    "OWNER_ACCOUNT_APPROVED",
                    "Tài khoản Chủ sân đã được duyệt",
                    "Chào mừng bạn đến với SPORTHUB! Hãy thiết lập thông tin cụm sân đầu tiên để bắt đầu nhận đặt lịch.",
                    "/owner/onboarding"
            );
        }
        return toUserResponse(saved);
    }

    // ===== 3B. TỪ CHỐI & XÓA HỒ SƠ CHỦ SÂN ĐANG CHỜ DUYỆT (GIẢI PHÓNG SĐT/EMAIL UNIQUE) =====
    @Transactional
    public void rejectPendingOwner(Long adminId, Long targetUserId) {
        verifyActiveAdmin(adminId);

        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy tài khoản."));

        if (!"FIELD_OWNER".equals(target.getRole()) || !"PENDING_APPROVAL".equals(target.getStatus())) {
            throw new IllegalStateException("Chỉ có thể từ chối hồ sơ Chủ sân đang ở trạng thái chờ duyệt.");
        }
        if (fieldRepository.countByOwnerId(target.getId()) > 0) {
            throw new IllegalStateException("Không thể xóa hồ sơ Chủ sân đã gắn cụm sân.");
        }

        userRepository.delete(target);
    }

    // ===== 4. HÀM PHỤ (DÙNG CHUNG CHO CÁC SERVICE KHU VỰC ADMIN) =====
    public void verifyActiveAdmin(Long adminId) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new SecurityException("Tài khoản quản trị không còn tồn tại."));
        if (!"ADMIN".equals(admin.getRole()) || !"ACTIVE".equals(admin.getStatus())) {
            throw new SecurityException("Tài khoản quản trị không còn hiệu lực.");
        }
    }

    private boolean matchesUserKeyword(User user, String normalizedKeyword) {
        String combined = TextNormalizer.normalize(
                user.getFullName() + " " + user.getUsername() + " " + user.getPhone()
        );
        return combined.contains(normalizedKeyword);
    }

    private AdminUserResponse toUserResponse(User u) {
        return new AdminUserResponse(
                u.getId(),
                u.getUsername(),
                u.getFullName(),
                u.getPhone(),
                u.getEmail(),
                u.getRole(),
                u.getStatus(),
                u.getCreatedAt()
        );
    }
}