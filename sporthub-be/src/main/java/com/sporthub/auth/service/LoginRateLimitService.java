package com.sporthub.auth.service;

import com.sporthub.common.exception.LoginBlockedException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Locale;

@Service
public class LoginRateLimitService {

    private static final Logger log = LoggerFactory.getLogger(LoginRateLimitService.class);
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final Duration WINDOW_TTL = Duration.ofMinutes(5);
    private static final String KEY_PREFIX = "auth:login-fail:";

    private final StringRedisTemplate redisTemplate;

    public LoginRateLimitService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    // ===== 1. KIỂM TRA TÀI KHOẢN CÓ ĐANG BỊ TẠM KHÓA ĐĂNG NHẬP KHÔNG =====
    public void checkNotBlocked(String account) {
        String key = buildKey(account);
        try {
            String rawCount = redisTemplate.opsForValue().get(key);
            if (parseAttempts(rawCount) >= MAX_FAILED_ATTEMPTS) {
                Long ttlSeconds = redisTemplate.getExpire(key);
                throw new LoginBlockedException(buildBlockedMessage(ttlSeconds));
            }
        } catch (DataAccessException e) {
            log.warn("Không kết nối được Redis khi kiểm tra giới hạn đăng nhập {}: {}", key, e.getMessage());
        }
    }

    // ===== 2. GHI NHẬN 1 LẦN ĐĂNG NHẬP SAI (TỐI ĐA 5 LẦN / 5 PHÚT) =====
    public void recordFailedAttempt(String account) {
        String key = buildKey(account);
        try {
            Long attempts = redisTemplate.opsForValue().increment(key);
            if (attempts != null && attempts == 1L) {
                redisTemplate.expire(key, WINDOW_TTL);
            }
        } catch (DataAccessException e) {
            log.warn("Không kết nối được Redis khi ghi nhận đăng nhập sai {}: {}", key, e.getMessage());
        }
    }

    // ===== 3. XÓA BỘ ĐẾM KHI ĐĂNG NHẬP THÀNH CÔNG =====
    public void clearFailedAttempts(String account) {
        String key = buildKey(account);
        try {
            redisTemplate.delete(key);
        } catch (DataAccessException e) {
            log.warn("Không kết nối được Redis khi xóa bộ đếm đăng nhập {}: {}", key, e.getMessage());
        }
    }

    private String buildKey(String account) {
        return KEY_PREFIX + account.trim().toLowerCase(Locale.ROOT);
    }

    private int parseAttempts(String rawCount) {
        if (rawCount == null || rawCount.isBlank()) {
            return 0;
        }
        try {
            return Integer.parseInt(rawCount);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private String buildBlockedMessage(Long ttlSeconds) {
        if (ttlSeconds == null || ttlSeconds <= 0) {
            return "Bạn đã đăng nhập sai quá 5 lần. Vui lòng thử lại sau 5 phút.";
        }
        if (ttlSeconds < 60) {
            return "Bạn đã đăng nhập sai quá 5 lần. Vui lòng thử lại sau " + ttlSeconds + " giây.";
        }
        long minutes = (ttlSeconds + 59) / 60;
        return "Bạn đã đăng nhập sai quá 5 lần. Vui lòng thử lại sau " + minutes + " phút.";
    }
}