package com.sporthub.auth.service;

import com.sporthub.auth.dto.LoginRequest;
import com.sporthub.auth.dto.LoginResponse;
import com.sporthub.auth.dto.RegisterRequest;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.security.JwtService;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho AuthService (đăng ký, đăng nhập, phân luồng trạng thái tài khoản và chống brute-force)
@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;
    @Mock
    private NotificationService notificationService;
    @Mock
    private LoginRateLimitService loginRateLimitService;

    private AuthService authService;

    // Chạy trước mỗi ca test: khởi tạo AuthService thật với các dependency giả (mock)
    @BeforeEach
    void setUp() {
        authService = new AuthService(
                userRepository, passwordEncoder, jwtService, notificationService, loginRateLimitService
        );
    }

    // Hàm phụ: tạo nhanh form đăng ký giả có khoảng trắng thừa để kiểm tra việc chuẩn hóa dữ liệu
    private RegisterRequest buildRegisterRequest(String role, String email) {
        RegisterRequest req = new RegisterRequest();
        req.setUsername("  player_01 ");
        req.setFullName("  Nguyễn Văn An ");
        req.setPhone(" 0901234567 ");
        req.setEmail(email);
        req.setPassword("Sporthub1");
        req.setConfirmPassword("Sporthub1");
        req.setRole(role);
        return req;
    }

    // ===== 1. ĐĂNG KÝ TÀI KHOẢN =====
    // Đăng ký Người chơi: lưu trạng thái ACTIVE ngay, chuẩn hóa email chữ thường và không gửi thông báo cho Admin
    @Test
    void register_player_savesActiveUserAndDoesNotNotifyAdmins() {
        RegisterRequest req = buildRegisterRequest("PLAYER", "  Player@Sporthub.VN ");
        when(userRepository.existsByUsername("player_01")).thenReturn(false);
        when(userRepository.existsByPhone("0901234567")).thenReturn(false);
        when(userRepository.existsByEmail("player@sporthub.vn")).thenReturn(false);
        when(passwordEncoder.encode("Sporthub1")).thenReturn("$bcrypt");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(10L);
            return u;
        });

        Long id = authService.register(req);

        assertEquals(10L, id);
        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertEquals("ACTIVE", captor.getValue().getStatus());
        assertEquals("player@sporthub.vn", captor.getValue().getEmail());
        verify(notificationService, never()).notifyAllAdmins(anyString(), anyString(), anyString(), anyString());
    }

    // Đăng ký Chủ sân: lưu trạng thái PENDING_APPROVAL (chờ duyệt), đổi email rỗng thành null và báo cho toàn bộ Admin
    @Test
    void register_fieldOwner_savesPendingApprovalAndNotifiesAdmins() {
        RegisterRequest req = buildRegisterRequest("FIELD_OWNER", "   ");
        when(userRepository.existsByUsername("player_01")).thenReturn(false);
        when(userRepository.existsByPhone("0901234567")).thenReturn(false);
        when(passwordEncoder.encode("Sporthub1")).thenReturn("$bcrypt");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(20L);
            return u;
        });

        Long id = authService.register(req);

        assertEquals(20L, id);
        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertEquals("PENDING_APPROVAL", captor.getValue().getStatus());
        assertNull(captor.getValue().getEmail());
        verify(notificationService).notifyAllAdmins(
                eq("ADMIN_OWNER_PENDING"), anyString(), anyString(),
                eq("/admin/users?role=FIELD_OWNER&status=PENDING_APPROVAL")
        );
    }

    // Đăng ký sai xác nhận mật khẩu: từ chối (400) và không lưu xuống DB
    @Test
    void register_mismatchedPassword_throwsIllegalArgument() {
        RegisterRequest req = buildRegisterRequest("PLAYER", null);
        req.setConfirmPassword("KhacMatKhau1");

        assertThrows(IllegalArgumentException.class, () -> authService.register(req));
        verify(userRepository, never()).save(any());
    }

    // Đăng ký bị trùng tên đăng nhập, số điện thoại hoặc email: ném lỗi IllegalArgumentException
    @Test
    void register_duplicateUsernamePhoneOrEmail_throwsIllegalArgument() {
        RegisterRequest req1 = buildRegisterRequest("PLAYER", "a@b.vn");
        when(userRepository.existsByUsername("player_01")).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> authService.register(req1));

        RegisterRequest req2 = buildRegisterRequest("PLAYER", "a@b.vn");
        when(userRepository.existsByUsername("player_01")).thenReturn(false);
        when(userRepository.existsByPhone("0901234567")).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> authService.register(req2));

        RegisterRequest req3 = buildRegisterRequest("PLAYER", "a@b.vn");
        when(userRepository.existsByPhone("0901234567")).thenReturn(false);
        when(userRepository.existsByEmail("a@b.vn")).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> authService.register(req3));
    }

    // ===== 2. ĐĂNG NHẬP & KIỂM SOÁT TRẠNG THÁI =====
    // Đăng nhập tài khoản ACTIVE hợp lệ: kiểm tra không bị khóa, xóa bộ đếm sai và cấp JWT token
    @Test
    void login_validActiveUser_clearsRateLimitAndReturnsJwt() {
        User user = new User();
        user.setId(5L);
        user.setUsername("player_01");
        user.setFullName("Nguyễn Văn An");
        user.setPhone("0901234567");
        user.setEmail("an@sporthub.vn");
        user.setRole("PLAYER");
        user.setStatus("ACTIVE");
        user.setPasswordHash("$hash");

        LoginRequest req = new LoginRequest();
        req.setAccount("  player_01 ");
        req.setPassword("Sporthub1");

        when(userRepository.findByUsernameOrPhone("player_01", "player_01")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("Sporthub1", "$hash")).thenReturn(true);
        when(jwtService.generateToken(5L, "PLAYER")).thenReturn("jwt-token");

        LoginResponse res = authService.login(req);

        verify(loginRateLimitService).checkNotBlocked("player_01");
        verify(loginRateLimitService).clearFailedAttempts("player_01");
        assertEquals("jwt-token", res.token());
        assertEquals("PLAYER", res.user().role());
    }

    // Đăng nhập sai tài khoản hoặc sai mật khẩu: cộng dồn bộ đếm đăng nhập sai và ném SecurityException (401)
    @Test
    void login_wrongPasswordOrUnknownAccount_recordsFailedAttemptAndThrows() {
        LoginRequest req = new LoginRequest();
        req.setAccount("unknown");
        req.setPassword("Wrong123");

        when(userRepository.findByUsernameOrPhone("unknown", "unknown")).thenReturn(Optional.empty());

        assertThrows(SecurityException.class, () -> authService.login(req));
        verify(loginRateLimitService).recordFailedAttempt("unknown");
        verify(loginRateLimitService, never()).clearFailedAttempts(anyString());
    }

    // Chủ sân chưa được duyệt (PENDING_APPROVAL) đăng nhập đúng mật khẩu: xóa đếm sai nhưng từ chối vào kèm thông báo chờ duyệt
    @Test
    void login_pendingOwner_rejectsWithPendingMessage() {
        User owner = new User();
        owner.setStatus("PENDING_APPROVAL");
        owner.setPasswordHash("$hash");

        LoginRequest req = new LoginRequest();
        req.setAccount("owner1");
        req.setPassword("Sporthub1");

        when(userRepository.findByUsernameOrPhone("owner1", "owner1")).thenReturn(Optional.of(owner));
        when(passwordEncoder.matches("Sporthub1", "$hash")).thenReturn(true);

        SecurityException ex = assertThrows(SecurityException.class, () -> authService.login(req));
        assertEquals("Tài khoản Chủ sân đang chờ Ban quản trị phê duyệt. Vui lòng liên hệ hỗ trợ.", ex.getMessage());
        verify(loginRateLimitService).clearFailedAttempts("owner1");
    }

    // Tài khoản bị khóa (LOCKED) đăng nhập: từ chối và không cấp JWT token
    @Test
    void login_lockedAccount_rejectsLogin() {
        User locked = new User();
        locked.setStatus("LOCKED");
        locked.setPasswordHash("$hash");

        LoginRequest req = new LoginRequest();
        req.setAccount("locked1");
        req.setPassword("Sporthub1");

        when(userRepository.findByUsernameOrPhone("locked1", "locked1")).thenReturn(Optional.of(locked));
        when(passwordEncoder.matches("Sporthub1", "$hash")).thenReturn(true);

        assertThrows(SecurityException.class, () -> authService.login(req));
        verify(jwtService, never()).generateToken(any(), anyString());
    }
}