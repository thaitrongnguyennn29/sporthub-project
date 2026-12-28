package com.sporthub.user.service;

import com.sporthub.user.dto.ChangePasswordRequest;
import com.sporthub.user.dto.UpdateProfileRequest;
import com.sporthub.user.dto.UserResponse;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho UserService (lấy hồ sơ hiện tại, cập nhật thông tin cá nhân và đổi mật khẩu)
@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;

    private UserService userService;

    // Chạy trước mỗi ca test: khởi tạo UserService thật với UserRepository và PasswordEncoder giả
    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository, passwordEncoder);
    }

    // Hàm phụ: tạo nhanh 1 tài khoản Người chơi đang ACTIVE giả trong RAM
    private User buildActiveUser() {
        User user = new User();
        user.setId(1L);
        user.setUsername("player1");
        user.setFullName("Nguyễn Văn A");
        user.setPhone("0901234567");
        user.setEmail("a@sporthub.vn");
        user.setRole("PLAYER");
        user.setStatus("ACTIVE");
        user.setPasswordHash("$oldHash");
        return user;
    }

    // Lấy thông tin tài khoản hiện tại: trả đúng user đang ACTIVE và chặn khi không tồn tại hoặc bị khóa (401)
    @Test
    void getCurrentUser_returnsActiveUserAndRejectsMissingOrLocked() {
        User active = buildActiveUser();
        when(userRepository.findById(1L)).thenReturn(Optional.of(active));
        UserResponse res = userService.getCurrentUser(1L);
        assertEquals("player1", res.username());

        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(SecurityException.class, () -> userService.getCurrentUser(99L));

        User locked = buildActiveUser();
        locked.setStatus("LOCKED");
        when(userRepository.findById(2L)).thenReturn(Optional.of(locked));
        assertThrows(SecurityException.class, () -> userService.getCurrentUser(2L));
    }

    // Cập nhật hồ sơ hợp lệ: cắt khoảng trắng thừa họ tên/SĐT và chuyển email toàn dấu cách về null
    @Test
    void updateProfile_updatesNormalizedFieldsAndClearsBlankEmail() {
        User active = buildActiveUser();
        when(userRepository.findById(1L)).thenReturn(Optional.of(active));
        when(userRepository.existsByPhoneAndIdNot("0912345678", 1L)).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdateProfileRequest req = new UpdateProfileRequest();
        req.setFullName("  Trần Văn B ");
        req.setPhone(" 0912345678 ");
        req.setEmail("   ");

        UserResponse res = userService.updateProfile(1L, req);

        assertEquals("Trần Văn B", res.fullName());
        assertEquals("0912345678", res.phone());
        assertNull(res.email());
    }

    // Chặn cập nhật hồ sơ khi số điện thoại hoặc email mới bị trùng với tài khoản khác (400)
    @Test
    void updateProfile_rejectsDuplicatePhoneOrEmail() {
        User active = buildActiveUser();
        when(userRepository.findById(1L)).thenReturn(Optional.of(active));

        UpdateProfileRequest dupPhone = new UpdateProfileRequest();
        dupPhone.setFullName("Trần B");
        dupPhone.setPhone("0988888888");
        dupPhone.setEmail("new@sporthub.vn");
        when(userRepository.existsByPhoneAndIdNot("0988888888", 1L)).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> userService.updateProfile(1L, dupPhone));

        when(userRepository.existsByPhoneAndIdNot("0988888888", 1L)).thenReturn(false);
        when(userRepository.existsByEmailIgnoreCaseAndIdNot("new@sporthub.vn", 1L)).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> userService.updateProfile(1L, dupPhone));
    }

    // Đổi mật khẩu hợp lệ: khớp mật khẩu cũ, khác mật khẩu cũ -> mã hóa mật khẩu mới và lưu xuống DB
    @Test
    void changePassword_updatesPasswordWhenValid() {
        User active = buildActiveUser();
        when(userRepository.findById(1L)).thenReturn(Optional.of(active));
        when(passwordEncoder.matches("OldPass1", "$oldHash")).thenReturn(true);
        when(passwordEncoder.matches("NewPass2", "$oldHash")).thenReturn(false);
        when(passwordEncoder.encode("NewPass2")).thenReturn("$newHash");

        ChangePasswordRequest req = new ChangePasswordRequest();
        req.setCurrentPassword("OldPass1");
        req.setNewPassword("NewPass2");
        req.setConfirmNewPassword("NewPass2");

        userService.changePassword(1L, req);

        assertEquals("$newHash", active.getPasswordHash());
        verify(userRepository).save(active);
    }

    // Chặn đổi mật khẩu sai điều kiện: xác nhận không khớp, sai mật khẩu hiện tại hoặc mật khẩu mới trùng mật khẩu cũ
    @Test
    void changePassword_rejectsMismatchWrongCurrentOrSamePassword() {
        ChangePasswordRequest mismatch = new ChangePasswordRequest();
        mismatch.setCurrentPassword("OldPass1");
        mismatch.setNewPassword("NewPass2");
        mismatch.setConfirmNewPassword("OtherPass3");
        assertThrows(IllegalArgumentException.class, () -> userService.changePassword(1L, mismatch));

        User active = buildActiveUser();
        when(userRepository.findById(1L)).thenReturn(Optional.of(active));

        ChangePasswordRequest wrongCurrent = new ChangePasswordRequest();
        wrongCurrent.setCurrentPassword("Wrong123");
        wrongCurrent.setNewPassword("NewPass2");
        wrongCurrent.setConfirmNewPassword("NewPass2");
        when(passwordEncoder.matches("Wrong123", "$oldHash")).thenReturn(false);
        assertThrows(IllegalArgumentException.class, () -> userService.changePassword(1L, wrongCurrent));

        ChangePasswordRequest samePass = new ChangePasswordRequest();
        samePass.setCurrentPassword("OldPass1");
        samePass.setNewPassword("OldPass1");
        samePass.setConfirmNewPassword("OldPass1");
        when(passwordEncoder.matches("OldPass1", "$oldHash")).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> userService.changePassword(1L, samePass));

        verify(userRepository, never()).save(any());
    }
}