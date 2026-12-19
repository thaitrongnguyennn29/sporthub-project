package com.sporthub.user.service;

import com.sporthub.user.dto.ChangePasswordRequest;
import com.sporthub.user.dto.UpdateProfileRequest;
import com.sporthub.user.dto.UserResponse;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // ===== 1. LẤY THÔNG TIN NGƯỜI DÙNG HIỆN TẠI =====
    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId) {
        User user = findActiveUser(userId);
        return toResponse(user);
    }

    // ===== 2. CẬP NHẬT HỒ SƠ CÁ NHÂN (HỌ TÊN, SĐT, EMAIL) =====
    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = findActiveUser(userId);

        String fullName = request.getFullName().trim();
        String phone = request.getPhone().trim();
        String email = normalizeEmail(request.getEmail());

        if (userRepository.existsByPhoneAndIdNot(phone, userId)) {
            throw new IllegalArgumentException("Số điện thoại này đã được sử dụng bởi tài khoản khác.");
        }
        if (email != null && userRepository.existsByEmailIgnoreCaseAndIdNot(email, userId)) {
            throw new IllegalArgumentException("Email này đã được sử dụng bởi tài khoản khác.");
        }

        user.setFullName(fullName);
        user.setPhone(phone);
        user.setEmail(email);

        return toResponse(userRepository.save(user));
    }

    // ===== 3. ĐỔI MẬT KHẨU TÀI KHOẢN HIỆN TẠI =====
    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmNewPassword())) {
            throw new IllegalArgumentException("Xác nhận mật khẩu mới không khớp.");
        }

        User user = findActiveUser(userId);

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Mật khẩu hiện tại không chính xác.");
        }
        if (passwordEncoder.matches(request.getNewPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Mật khẩu mới phải khác mật khẩu hiện tại.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    // ===== 4. HÀM PHỤ =====
    private User findActiveUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new SecurityException("Tài khoản không còn tồn tại."));

        if (!"ACTIVE".equals(user.getStatus())) {
            throw new SecurityException("Tài khoản không thể sử dụng.");
        }
        return user;
    }

    private UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getPhone(),
                user.getEmail(),
                user.getRole()
        );
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            return null;
        }
        return email.trim().toLowerCase();
    }
}