package com.sporthub.field.repository;

import com.sporthub.field.dto.WardOptionResponse;
import com.sporthub.field.entity.Field;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface FieldRepository extends JpaRepository<Field, Long>, JpaSpecificationExecutor<Field> {

    // ===== 1. LẤY TOP 3 SÂN BÓNG NỔI BẬT (ĐÁNH GIÁ >= 4.0 SAO, ƯU TIÊN LƯỢT ĐÁNH GIÁ NHIỀU) =====
    List<Field> findTop3ByStatusAndRatingGreaterThanEqualOrderByReviewsCountDescRatingDesc(
            String status, BigDecimal minRating
    );

    // ===== 2. LẤY DANH SÁCH PHƯỜNG/XÃ HIỆN CÓ TRONG DB =====
    @Query("""
            SELECT new com.sporthub.field.dto.WardOptionResponse(
                f.ward,
                COALESCE(MAX(f.legacyArea), ''),
                f.city,
                COUNT(f)
            )
            FROM Field f
            WHERE f.status = 'ACTIVE'
            GROUP BY f.ward, f.city
            ORDER BY COUNT(f) DESC, f.ward ASC
            """)
    List<WardOptionResponse> findWardOptions();

    Optional<Field> findByIdAndStatus(Long id, String status);

    boolean existsByIdAndStatus(Long id, String status);

    long countByStatus(String status);

    List<Field> findAllByOrderByIdAsc();

    // ===== 3. TRUY VẤN CƠ SỞ THEO CHỦ SÂN =====
    List<Field> findByOwnerIdOrderByIdAsc(Long ownerId);

    long countByOwnerId(Long ownerId);
}