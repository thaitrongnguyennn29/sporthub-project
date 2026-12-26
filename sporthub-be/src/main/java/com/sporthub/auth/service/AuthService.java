package com.sporthub.auth.service;

import com.sporthub.auth.dto.LoginRequest;
import com.sporthub.auth.dto.LoginResponse;
import com.sporthub.auth.dto.RegisterRequest;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.security.JwtService;
import com.sporthub.user.dto.UserResponse;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Locale;
import java.util.Objects;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final NotificationService notificationService;
    private final LoginRateLimitService loginRateLimitService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            NotificationService notificationService,
            LoginRateLimitService loginRateLimitService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.notificationService = notificationService;
        this.loginRateLimitService = loginRateLimitService;
    }

    // ===== 1. XỬ LÝ ĐĂNG KÝ TÀI KHOẢN =====
    @Transactional
    public Long register(RegisterRequest request) {
        if (!Objects.equals(request.getPassword(), request.getConfirmPassword())) {
            throw new IllegalArgumentException("Mật khẩu xác nhận không khớp.");
        }

        String username = request.getUsername().trim();
        String phone = request.getPhone().trim();

        if (userRepository.existsByUsername(username)) {
            throw new IllegalArgumentException("Tên đăng nhập đã được sử dụng.");
        }

        if (userRepository.existsByPhone(phone)) {
            throw new IllegalArgumentException("Số điện thoại đã được sử dụng.");
        }

        String email = request.getEmail();
        if (email != null && !email.isBlank()) {
            email = email.trim().toLowerCase(Locale.ROOT);
            if (userRepository.existsByEmail(email)) {
                throw new IllegalArgumentException("Email đã được sử dụng.");
            }
        } else {
            email = null;
        }

        User user = new User();
        user.setUsername(username);
        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPhone(phone);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        // Nếu là Chủ sân bóng thì trạng thái là chờ duyệt (PENDING_APPROVAL), Người chơi là ACTIVE
        String accountStatus = "FIELD_OWNER".equals(request.getRole()) ? "PENDING_APPROVAL" : "ACTIVE";
        user.setStatus(accountStatus);
        user.setCreatedAt(OffsetDateTime.now(ZoneOffset.UTC));

        User saved = userRepository.save(user);
        if ("FIELD_OWNER".equals(saved.getRole())) {
            notificationService.notifyAllAdmins(
                    "ADMIN_OWNER_PENDING",
                    "Chủ sân mới chờ duyệt tài khoản",
                    saved.getFullName() + " (@" + saved.getUsername() + ", SĐT " + saved.getPhone()
                            + ") vừa đăng ký tài khoản Chủ sân và đang chờ phê duyệt.",
                    "/admin/users?role=FIELD_OWNER&status=PENDING_APPROVAL"
            );
        }
        return saved.getId();
    }

    // ===== 2. XỬ LÝ ĐĂNG NHẬP & PHÁT HÀNH TOKEN =====
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String account = request.getAccount().trim();
        loginRateLimitService.checkNotBlocked(account);

        User user = userRepository
                .findByUsernameOrPhone(account, account)
                .orElse(null);

        if (user == null || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            loginRateLimitService.recordFailedAttempt(account);
            throw new SecurityException("Tài khoản hoặc mật khẩu không đúng.");
        }

        loginRateLimitService.clearFailedAttempts(account);

        // Kiểm tra tài khoản Chủ sân có đang chờ phê duyệt hay không
        if ("PENDING_APPROVAL".equals(user.getStatus())) {
            throw new SecurityException("Tài khoản Chủ sân đang chờ Ban quản trị phê duyệt. Vui lòng liên hệ hỗ trợ.");
        }

        if (!"ACTIVE".equals(user.getStatus())) {
            throw new SecurityException("Tài khoản đã bị khóa hoặc không thể đăng nhập.");
        }

        String token = jwtService.generateToken(user.getId(), user.getRole());

        UserResponse userResponse = new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getPhone(),
                user.getEmail(),
                user.getRole()
        );

        return new LoginResponse("Đăng nhập thành công.", token, userResponse);
    }
}
