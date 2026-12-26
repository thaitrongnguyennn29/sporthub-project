package com.sporthub.common.util;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

public final class ScheduleTimeUtils {

    public static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    public static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");
    public static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private ScheduleTimeUtils() {}

    // Lấy thời điểm hiện tại theo múi giờ Việt Nam
    public static ZonedDateTime nowVn() {
        return ZonedDateTime.now(VN_ZONE);
    }

    // Kiểm tra 1 khung giờ đã trôi qua so với thời điểm hiện tại ở Việt Nam chưa
    public static boolean isSlotPast(LocalDate targetDate, LocalTime startTime, ZonedDateTime nowVn) {
        LocalDate today = nowVn.toLocalDate();
        if (targetDate.isBefore(today)) {
            return true;
        }
        if (targetDate.isAfter(today)) {
            return false;
        }
        return !startTime.isAfter(nowVn.toLocalTime());
    }

    public static String formatTime(LocalTime time) {
        return time == null ? "" : time.format(TIME_FORMATTER);
    }

    public static String formatDate(LocalDate date) {
        return date == null ? "" : date.format(DATE_FORMATTER);
    }

    public static LocalTime parseTime(String timeText) {
        return LocalTime.parse(timeText.trim(), TIME_FORMATTER);
    }

    // Xác định trạng thái thực của đơn (đơn PENDING quá hạn 3 phút coi là EXPIRED)
    public static String resolveEffectiveBookingStatus(String status, OffsetDateTime expiresAt, OffsetDateTime now) {
        if ("PENDING".equals(status) && expiresAt != null && !expiresAt.isAfter(now)) {
            return "EXPIRED";
        }
        return status;
    }

    public static String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    // Định dạng tiền VNĐ có dấu chấm phân cách hàng nghìn (vd: 320.000đ)
    public static String formatVnd(int amount) {
        return String.format("%,dđ", amount).replace(',', '.');
    }
}