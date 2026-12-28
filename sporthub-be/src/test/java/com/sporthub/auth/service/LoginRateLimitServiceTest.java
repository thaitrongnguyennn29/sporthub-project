package com.sporthub.auth.service;

import com.sporthub.common.exception.LoginBlockedException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho LoginRateLimitService (giới hạn đăng nhập sai 5 lần khóa 5 phút trên Redis)
@ExtendWith(MockitoExtension.class)
class LoginRateLimitServiceTest {

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    private LoginRateLimitService service;

    // Chạy trước mỗi ca test: tạo LoginRateLimitService với kết nối Redis giả (mock)
    @BeforeEach
    void setUp() {
        service = new LoginRateLimitService(redisTemplate);
    }

    // Kiểm tra chưa bị khóa: số lần sai < 5, chưa có key hoặc giá trị rác vẫn cho phép đăng nhập
    @Test
    void checkNotBlocked_allowsBelowLimitOrInvalidCounter() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("auth:login-fail:player1")).thenReturn("4", null, "not-a-number");

        assertDoesNotThrow(() -> service.checkNotBlocked("  Player1 "));
        assertDoesNotThrow(() -> service.checkNotBlocked("player1"));
        assertDoesNotThrow(() -> service.checkNotBlocked("player1"));
    }

    // Kiểm tra khi đã sai >= 5 lần: chặn (429) và hiển thị đúng thời gian chờ còn lại theo giây, phút hoặc mặc định 5 phút
    @Test
    void checkNotBlocked_throwsWithSecondsMinutesAndFallbackMessageWhenBlocked() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.get("auth:login-fail:player1")).thenReturn("5");

        when(redisTemplate.getExpire("auth:login-fail:player1")).thenReturn(45L);
        LoginBlockedException secEx = assertThrows(LoginBlockedException.class,
                () -> service.checkNotBlocked("player1"));
        assertTrue(secEx.getMessage().contains("45 giây"));

        when(redisTemplate.getExpire("auth:login-fail:player1")).thenReturn(125L);
        LoginBlockedException minEx = assertThrows(LoginBlockedException.class,
                () -> service.checkNotBlocked("player1"));
        assertTrue(minEx.getMessage().contains("3 phút"));

        when(redisTemplate.getExpire("auth:login-fail:player1")).thenReturn(-1L);
        LoginBlockedException fallbackEx = assertThrows(LoginBlockedException.class,
                () -> service.checkNotBlocked("player1"));
        assertTrue(fallbackEx.getMessage().contains("5 phút"));
    }

    // Ghi nhận đăng nhập sai: chỉ đặt thời hạn khóa 5 phút (TTL) ở lần sai đầu tiên để tránh gia hạn vô hạn
    @Test
    void recordFailedAttempt_setsTtlOnlyOnFirstFailure() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.increment("auth:login-fail:player1")).thenReturn(1L, 2L);

        service.recordFailedAttempt("Player1");
        verify(redisTemplate).expire("auth:login-fail:player1", Duration.ofMinutes(5));

        service.recordFailedAttempt("Player1");
        verify(redisTemplate).expire("auth:login-fail:player1", Duration.ofMinutes(5));
    }

    // Xóa bộ đếm sai sau khi đăng nhập thành công: cắt khoảng trắng và xóa đúng key trên Redis
    @Test
    void clearFailedAttempts_deletesNormalizedRedisKey() {
        service.clearFailedAttempts("  0901234567 ");
        verify(redisTemplate).delete("auth:login-fail:0901234567");
    }

    // Khi Redis gặp sự cố (mất kết nối): bỏ qua êm (fail-open) để không khóa nhầm toàn bộ người dùng
    @Test
    void redisError_allowsLoginWithoutThrowing() {
        DataAccessResourceFailureException redisDown = new DataAccessResourceFailureException("Redis down");
        when(redisTemplate.opsForValue()).thenThrow(redisDown);
        when(redisTemplate.delete("auth:login-fail:player1")).thenThrow(redisDown);

        assertDoesNotThrow(() -> service.checkNotBlocked("player1"));
        assertDoesNotThrow(() -> service.recordFailedAttempt("player1"));
        assertDoesNotThrow(() -> service.clearFailedAttempts("player1"));
        verify(redisTemplate, never()).expire("auth:login-fail:player1", Duration.ofMinutes(5));
    }
}