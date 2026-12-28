package com.sporthub.booking.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.data.redis.core.script.DefaultRedisScript;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho SlotLockService (khóa phân tán Redis TTL 5 giây chống đặt trùng cùng ô sân)
@ExtendWith(MockitoExtension.class)
class SlotLockServiceTest {

    @Mock
    private StringRedisTemplate redisTemplate;
    @Mock
    private ValueOperations<String, String> valueOperations;

    private SlotLockService slotLockService;
    private final LocalDate date = LocalDate.of(2026, 12, 30);
    private final LocalTime time = LocalTime.of(18, 0);

    // Chạy trước mỗi ca test: tạo SlotLockService với kết nối Redis giả (mock)
    @BeforeEach
    void setUp() {
        slotLockService = new SlotLockService(redisTemplate);
    }

    // Xin khóa ô sân trên Redis: trả về mã token khi giữ khóa thành công và trả null khi đang có người khác giữ
    @Test
    void tryAcquireLock_returnsTokenWhenFreeAndNullWhenLocked() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(valueOperations.setIfAbsent(
                eq("lock:slot:10:2026-12-30:18:00"), anyString(), eq(Duration.ofSeconds(5))
        )).thenReturn(true, false);

        assertNotNull(slotLockService.tryAcquireLock(10L, date, time));
        assertNull(slotLockService.tryAcquireLock(10L, date, time));
    }

    // Khi Redis bị lỗi/mất kết nối: trả mã FALLBACK_NO_REDIS để vẫn cho đi tiếp (nhờ DB unique index bảo vệ phía sau)
    @Test
    void tryAcquireLock_returnsFallbackTokenWhenRedisUnavailable() {
        when(redisTemplate.opsForValue()).thenThrow(new DataAccessResourceFailureException("Redis down"));

        String token = slotLockService.tryAcquireLock(10L, date, time);
        assertEquals("FALLBACK_NO_REDIS", token);
    }

    // Nhả khóa ô sân: bỏ qua nếu token null/fallback; chỉ chạy Lua script xóa khóa đúng chủ sở hữu khi có token thật
    @Test
    @SuppressWarnings("unchecked")
    void releaseLock_skipsNullOrFallbackAndExecutesLuaForRealToken() {
        slotLockService.releaseLock(10L, date, time, null);
        slotLockService.releaseLock(10L, date, time, "FALLBACK_NO_REDIS");
        verify(redisTemplate, never()).execute(any(DefaultRedisScript.class), any(), any());

        slotLockService.releaseLock(10L, date, time, "real-token");
        verify(redisTemplate).execute(
                any(DefaultRedisScript.class),
                eq(List.of("lock:slot:10:2026-12-30:18:00")),
                eq("real-token")
        );
    }

    // Khi Redis gặp lỗi lúc nhả khóa: bỏ qua êm, không ném lỗi làm hỏng kết quả đặt sân của khách
    @Test
    @SuppressWarnings("unchecked")
    void releaseLock_ignoresRedisError() {
        when(redisTemplate.execute(any(DefaultRedisScript.class), any(), any()))
                .thenThrow(new DataAccessResourceFailureException("Redis down"));

        assertDoesNotThrow(() -> slotLockService.releaseLock(10L, date, time, "real-token"));
    }
}