package com.sporthub.common.util;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Bộ unit test cho ScheduleTimeUtils (kiểm tra giờ quá khứ, múi giờ Việt Nam, định dạng ngày/giờ/tiền và trạng thái hết hạn)
class ScheduleTimeUtilsTest {

    // ===== 1. KIỂM TRA KHUNG GIỜ QUÁ KHỨ & MÚI GIỜ VIỆT NAM =====
    // Kiểm tra isSlotPast: phân biệt đúng ca ngày hôm qua, hôm nay (đã qua / sắp tới), ngày mai và múi giờ VN
    @Test
    void isSlotPast_checksPastTodayAndFutureCorrectly() {
        ZonedDateTime nowVn = ZonedDateTime.of(
                LocalDate.of(2026, 12, 28),
                LocalTime.of(14, 0),
                ScheduleTimeUtils.VN_ZONE
        );

        assertTrue(ScheduleTimeUtils.isSlotPast(LocalDate.of(2026, 12, 27), LocalTime.of(20, 0), nowVn));
        assertFalse(ScheduleTimeUtils.isSlotPast(LocalDate.of(2026, 12, 29), LocalTime.of(6, 0), nowVn));
        assertTrue(ScheduleTimeUtils.isSlotPast(LocalDate.of(2026, 12, 28), LocalTime.of(14, 0), nowVn));
        assertFalse(ScheduleTimeUtils.isSlotPast(LocalDate.of(2026, 12, 28), LocalTime.of(14, 30), nowVn));
        assertEquals(ScheduleTimeUtils.VN_ZONE, ScheduleTimeUtils.nowVn().getZone());
    }

    // ===== 2. ĐỊNH DẠNG NGÀY, GIỜ, TIỀN TỆ & CHUỖI =====
    // Kiểm tra các hàm định dạng giờ (HH:mm), ngày (dd/MM/yyyy), tiền VND, parse giờ và trim chuỗi (gồm cả đầu vào null)
    @Test
    void formatAndParseHelpers_handleNormalAndNullInputs() {
        assertEquals("17:30", ScheduleTimeUtils.formatTime(LocalTime.of(17, 30)));
        assertEquals("", ScheduleTimeUtils.formatTime(null));

        assertEquals("28/12/2026", ScheduleTimeUtils.formatDate(LocalDate.of(2026, 12, 28)));
        assertEquals("", ScheduleTimeUtils.formatDate(null));

        assertEquals(LocalTime.of(8, 15), ScheduleTimeUtils.parseTime(" 08:15 "));
        assertEquals("320.000đ", ScheduleTimeUtils.formatVnd(320000));

        assertNull(ScheduleTimeUtils.trimToNull(null));
        assertNull(ScheduleTimeUtils.trimToNull("   "));
        assertEquals("sporthub", ScheduleTimeUtils.trimToNull("  sporthub "));
    }

    // ===== 3. XÁC ĐỊNH TRẠNG THÁI THỰC CỦA ĐƠN GIỮ CHỖ =====
    // Kiểm tra resolveEffectiveBookingStatus: chỉ đổi sang EXPIRED khi đơn PENDING đã chạm/quá mốc expiresAt
    @Test
    void resolveEffectiveBookingStatus_marksExpiredOnlyWhenPendingPastDeadline() {
        OffsetDateTime now = OffsetDateTime.of(2026, 12, 28, 10, 0, 0, 0, ZoneOffset.UTC);

        assertEquals("EXPIRED",
                ScheduleTimeUtils.resolveEffectiveBookingStatus("PENDING", now, now));
        assertEquals("EXPIRED",
                ScheduleTimeUtils.resolveEffectiveBookingStatus("PENDING", now.minusSeconds(1), now));
        assertEquals("PENDING",
                ScheduleTimeUtils.resolveEffectiveBookingStatus("PENDING", now.plusMinutes(2), now));
        assertEquals("CONFIRMED",
                ScheduleTimeUtils.resolveEffectiveBookingStatus("CONFIRMED", now.minusMinutes(5), now));
    }
}