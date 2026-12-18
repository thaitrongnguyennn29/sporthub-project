package com.sporthub.booking.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Service
public class SlotLockService {

    private static final Logger log = LoggerFactory.getLogger(SlotLockService.class);
    private static final Duration LOCK_TTL = Duration.ofSeconds(5); // Khóa ngắn 5 giây chỉ trong lúc xử lý đặt sân
    private static final String FALLBACK_TOKEN = "FALLBACK_NO_REDIS";

    // Lua script nguyên tử: chỉ xóa khóa nếu đúng là token của chính request này tạo ra
    private static final DefaultRedisScript<Long> UNLOCK_SCRIPT = new DefaultRedisScript<>(
            "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
            Long.class
    );

    private final StringRedisTemplate redisTemplate;

    public SlotLockService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    // ===== 1. XIN KHÓA Ô SÂN TRONG 5 GIÂY (LỆNH REDIS: SET key token NX EX 5) =====
    // Trả về lockToken nếu giành được khóa; trả null nếu đang có người khác đặt trùng thời điểm
    public String tryAcquireLock(Long subFieldId, LocalDate bookingDate, LocalTime startTime) {
        String key = buildKey(subFieldId, bookingDate, startTime);
        String token = UUID.randomUUID().toString();
        try {
            Boolean acquired = redisTemplate.opsForValue().setIfAbsent(key, token, LOCK_TTL);
            return Boolean.TRUE.equals(acquired) ? token : null;
        } catch (DataAccessException e) {
            // Nếu mất mạng / Redis Cloud tạm lỗi -> vẫn cho đi tiếp để PostgreSQL (uq_bookings_active_slot) chốt chặn
            log.warn("Không kết nối được Redis khi khóa slot {}, chuyển sang chốt chặn bằng PostgreSQL: {}", key, e.getMessage());
            return FALLBACK_TOKEN;
        }
    }

    // ===== 2. NHẢ KHÓA NGAY SAU KHI TẠO ĐƠN XONG (TRONG KHỐI FINALLY) =====
    public void releaseLock(Long subFieldId, LocalDate bookingDate, LocalTime startTime, String lockToken) {
        if (lockToken == null || FALLBACK_TOKEN.equals(lockToken)) {
            return;
        }
        String key = buildKey(subFieldId, bookingDate, startTime);
        try {
            redisTemplate.execute(UNLOCK_SCRIPT, List.of(key), lockToken);
        } catch (DataAccessException e) {
            // Nếu nhả lỗi thì khóa cũng tự biến mất sau tối đa 5 giây nhờ LOCK_TTL
            log.warn("Không nhả được khóa Redis {}: {}", key, e.getMessage());
        }
    }

    private String buildKey(Long subFieldId, LocalDate bookingDate, LocalTime startTime) {
        return "lock:slot:" + subFieldId + ":" + bookingDate + ":" + startTime;
    }
}