package com.sporthub.booking.repository;

import com.sporthub.booking.entity.Booking;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Modifying;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    // ===== 1. LẤY CÁC ĐƠN ĐANG CHIẾM CHỖ TRONG NGÀY ĐỂ VẼ LỊCH BƯỚC 1 =====
    // Chỉ tính CONFIRMED hoặc PENDING chưa quá hạn expiresAt (đơn PENDING quá hạn tự coi là trống)
    @Query("""
            SELECT b
            FROM Booking b
            WHERE b.subFieldId IN :subFieldIds
              AND b.bookingDate = :bookingDate
              AND (
                    b.status = 'CONFIRMED'
                    OR (b.status = 'PENDING' AND b.expiresAt > :now)
                  )
            """)
    List<Booking> findActiveBookingsForSchedule(
            @Param("subFieldIds") List<Long> subFieldIds,
            @Param("bookingDate") LocalDate bookingDate,
            @Param("now") OffsetDateTime now
    );

    // ===== 2. DỌN ĐƠN PENDING QUÁ HẠN CỦA ĐÚNG Ô SÂN TRƯỚC KHI INSERT =====
    @Modifying(clearAutomatically = true)
    @Query("""
            UPDATE Booking b
            SET b.status = 'EXPIRED'
            WHERE b.subFieldId = :subFieldId
              AND b.bookingDate = :bookingDate
              AND b.startTime = :startTime
              AND b.status = 'PENDING'
              AND b.expiresAt <= :now
            """)
    int expireOverdueSlotBookings(
            @Param("subFieldId") Long subFieldId,
            @Param("bookingDate") LocalDate bookingDate,
            @Param("startTime") LocalTime startTime,
            @Param("now") OffsetDateTime now
    );

    // ===== 3. TÌM ĐƠN THEO MÃ CÔNG KHAI (SPH-...) =====
    Optional<Booking> findByBookingCode(String bookingCode);

    // ===== 4. JOB NỀN: CHUYỂN TẤT CẢ ĐƠN PENDING QUÁ HẠN SANG EXPIRED =====
    @Modifying(clearAutomatically = true)
    @Query("""
            UPDATE Booking b
            SET b.status = 'EXPIRED'
            WHERE b.status = 'PENDING'
              AND b.expiresAt <= :now
            """)
    int expireAllOverduePending(@Param("now") OffsetDateTime now);

    // ===== 5. LẤY DANH SÁCH LỊCH SỬ ĐẶT SÂN CỦA 1 NGƯỜI DÙNG (MỚI NHẤT LÊN ĐẦU) =====
    List<Booking> findByUserIdOrderByCreatedAtDesc(Long userId);

    long countByStatus(String status);

    interface FieldBookingCountRow {
        Long getFieldId();
        Long getBookingCount();
    }

    @Query("""
            SELECT sf.fieldId AS fieldId, COUNT(b.id) AS bookingCount
            FROM Booking b
            JOIN SubField sf ON sf.id = b.subFieldId
            WHERE b.status = 'CONFIRMED'
            GROUP BY sf.fieldId
            """)
    List<FieldBookingCountRow> countConfirmedBookingsByField();

    // ===== 6. LẤY TOÀN BỘ ĐƠN ĐẶT CỦA CÁC SÂN CON THUỘC 1 SÂN (MỚI NHẤT LÊN ĐẦU) =====
    List<Booking> findBySubFieldIdInOrderByBookingDateDescStartTimeDescCreatedAtDesc(List<Long> subFieldIds);

    // ===== 7. TRUY VẤN THỐNG KÊ TỔNG QUAN CHO 1 CƠ SỞ CHỦ SÂN =====
    @Query("""
            SELECT b
            FROM Booking b
            WHERE b.subFieldId IN :subFieldIds
              AND b.status = 'CONFIRMED'
              AND b.bookingDate BETWEEN :fromDate AND :toDate
            ORDER BY b.bookingDate ASC, b.startTime ASC
            """)
    List<Booking> findConfirmedBySubFieldIdsAndDateRange(
            @Param("subFieldIds") List<Long> subFieldIds,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate
    );

    @Query("""
            SELECT COUNT(b.id)
            FROM Booking b
            WHERE b.subFieldId IN :subFieldIds
              AND b.status = 'CONFIRMED'
              AND b.paymentStatus <> 'PAID'
            """)
    long countUnpaidConfirmedBySubFieldIds(@Param("subFieldIds") List<Long> subFieldIds);

    // ===== 8. KIỂM TRA ĐƠN CHƯA ĐÁ TRƯỚC KHI XÓA MỀM SÂN CON / XÓA KHUNG GIÁ =====
    @Query("""
            SELECT CASE WHEN COUNT(b.id) > 0 THEN true ELSE false END
            FROM Booking b
            WHERE b.subFieldId = :subFieldId
              AND (b.bookingDate > :today OR (b.bookingDate = :today AND b.endTime > :currentTime))
              AND (
                    b.status = 'CONFIRMED'
                    OR (b.status = 'PENDING' AND b.expiresAt > :now)
                  )
            """)
    boolean existsUpcomingActiveBookingForSubField(
            @Param("subFieldId") Long subFieldId,
            @Param("today") LocalDate today,
            @Param("currentTime") LocalTime currentTime,
            @Param("now") OffsetDateTime now
    );

    @Query("""
            SELECT CASE WHEN COUNT(b.id) > 0 THEN true ELSE false END
            FROM Booking b
            JOIN SubField sf ON sf.id = b.subFieldId
            WHERE sf.fieldId = :fieldId
              AND sf.fieldType = :fieldType
              AND b.startTime = :startTime
              AND b.endTime = :endTime
              AND (b.bookingDate > :today OR (b.bookingDate = :today AND b.endTime > :currentTime))
              AND (
                    b.status = 'CONFIRMED'
                    OR (b.status = 'PENDING' AND b.expiresAt > :now)
                  )
            """)
    boolean existsUpcomingActiveBookingForPricingSlot(
            @Param("fieldId") Long fieldId,
            @Param("fieldType") String fieldType,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("today") LocalDate today,
            @Param("currentTime") LocalTime currentTime,
            @Param("now") OffsetDateTime now
    );
}