package com.sporthub.field.service;

import com.sporthub.field.dto.FieldResponse;
import com.sporthub.field.dto.WardOptionResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.List;

@Service
public class FieldCacheService {

    private static final Logger log = LoggerFactory.getLogger(FieldCacheService.class);
    private static final Duration CACHE_TTL = Duration.ofMinutes(10); // Lưu cache 10 phút

    private static final String FEATURED_KEY = "cache:fields:featured";
    private static final String WARDS_KEY = "cache:fields:wards";

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public FieldCacheService(StringRedisTemplate redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    // ===== 1. CACHE TOP 3 SÂN NỔI BẬT (/api/fields/featured) =====
    public List<FieldResponse> getFeaturedFields() {
        return readList(FEATURED_KEY, new TypeReference<>() {});
    }

    public void saveFeaturedFields(List<FieldResponse> fields) {
        writeValue(FEATURED_KEY, fields);
    }

    // ===== 2. CACHE DANH SÁCH PHƯỜNG (/api/fields/wards) =====
    public List<WardOptionResponse> getWardOptions() {
        return readList(WARDS_KEY, new TypeReference<>() {});
    }

    public void saveWardOptions(List<WardOptionResponse> wards) {
        writeValue(WARDS_KEY, wards);
    }

    // ===== 3. XÓA CACHE KHI CHỦ SÂN / ADMIN THÊM HOẶC SỬA SÂN SAU NÀY =====
    public void evictAll() {
        try {
            redisTemplate.delete(List.of(FEATURED_KEY, WARDS_KEY));
        } catch (Exception e) {
            log.warn("Không xóa được cache Redis: {}", e.getMessage());
        }
    }

    // ===== 4. HÀM PHỤ ĐỌC / GHI JSON AN TOÀN (LỖI REDIS -> TỰ RƠI VỀ DB) =====
    private <T> List<T> readList(String key, TypeReference<List<T>> typeRef) {
        try {
            String json = redisTemplate.opsForValue().get(key);
            if (json == null || json.isBlank()) {
                return null;
            }
            return objectMapper.readValue(json, typeRef);
        } catch (Exception e) {
            log.warn("Đọc cache Redis {} thất bại, chuyển sang đọc PostgreSQL: {}", key, e.getMessage());
            return null;
        }
    }

    private void writeValue(String key, Object value) {
        try {
            String json = objectMapper.writeValueAsString(value);
            redisTemplate.opsForValue().set(key, json, CACHE_TTL);
        } catch (Exception e) {
            log.warn("Ghi cache Redis {} thất bại: {}", key, e.getMessage());
        }
    }
}