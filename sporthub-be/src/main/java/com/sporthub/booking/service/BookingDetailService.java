package com.sporthub.booking.service;

import com.sporthub.booking.dto.BookingDetailResponse;
import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.booking.dto.BookingSummaryResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

@Service
public class BookingDetailService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");

    private final BookingRepository bookingRepository;
    private final SubFieldRepository subFieldRepository;
    private final FieldRepository fieldRepository;
    private final PricingRuleRepository pricingRuleRepository;

    public BookingDetailService(
            BookingRepository bookingRepository,
            SubFieldRepository subFieldRepository,
            FieldRepository fieldRepository,
            PricingRuleRepository pricingRuleRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.subFieldRepository = subFieldRepository;
        this.fieldRepository = fieldRepository;
        this.pricingRuleRepository = pricingRuleRepository;
    }

    // ===== 1. LẤY CHI TIẾT 1 ĐƠN ĐẶT SÂN THEO MÃ (TRANG /bookings/:bookingCode) =====
    @Transactional
    public BookingDetailResponse getBookingDetail(String bookingCode, Long userId) {
        Booking booking = bookingRepository.findByBookingCode(bookingCode)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn đặt sân."));
        if (booking.getUserId() != null && !Objects.equals(booking.getUserId(), userId)) {
            throw new SecurityException("Bạn không có quyền xem đơn đặt sân này.");
        }

        // Nếu đơn PENDING vừa quá 3 phút mà job nền 30 giây chưa kịp quét -> đổi sang EXPIRED ngay
        OffsetDateTime now = ZonedDateTime.now(VN_ZONE).toOffsetDateTime();
        if ("PENDING".equals(booking.getStatus())
                && booking.getExpiresAt() != null
                && !booking.getExpiresAt().isAfter(now)) {
            booking.setStatus("EXPIRED");
            booking = bookingRepository.save(booking);
        }

        SubField subField = subFieldRepository.findById(booking.getSubFieldId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy sân con của đơn này."));
        Field field = fieldRepository.findById(subField.getFieldId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy cụm sân của đơn này."));

        PricingRule rule = pricingRuleRepository.findFirstByFieldIdAndFieldTypeAndStartTimeAndIsActiveTrue(
                subField.getFieldId(), subField.getFieldType(), booking.getStartTime()
        ).orElse(null);

        boolean isPeakHour = rule != null && Boolean.TRUE.equals(rule.getIsPeakHour());
        boolean allowPayLater = rule != null && Boolean.TRUE.equals(rule.getAllowPayLater());
        int depositPercent = rule != null && rule.getDepositPercent() != null
                ? rule.getDepositPercent().intValue()
                : 30;

        return new BookingDetailResponse(
                booking.getBookingCode(),
                booking.getStatus(),
                booking.getPaymentMethod(),
                booking.getPaymentStatus(),
                booking.getTotalAmount(),
                booking.getDepositAmount(),
                booking.getPaidAmount(),
                booking.getExpiresAt(),
                booking.getConfirmedAt(),
                booking.getCreatedAt(),
                booking.getBookingDate(),
                booking.getStartTime().format(TIME_FORMATTER),
                booking.getEndTime().format(TIME_FORMATTER),
                isPeakHour,
                allowPayLater,
                depositPercent,
                booking.getCustomerName(),
                booking.getCustomerPhone(),
                booking.getCustomerEmail(),
                booking.getNote(),
                subField.getId(),
                subField.getName(),
                subField.getFieldType(),
                field.getId(),
                field.getName(),
                formatFieldAddress(field),
                field.getPhone(),
                field.getCoverImage(),
                field.getGoogleMapsUrl()
        );
    }

    // ===== 2. LẤY DANH SÁCH LỊCH SỬ ĐẶT SÂN CỦA TÀI KHOẢN HIỆN TẠI (GET /api/bookings/me) =====
    @Transactional
    public List<BookingSummaryResponse> getMyBookings(Long userId) {
        // 2.1. Dọn các đơn PENDING quá 3 phút trước để trạng thái luôn đúng tức thì
        OffsetDateTime now = ZonedDateTime.now(VN_ZONE).toOffsetDateTime();
        bookingRepository.expireAllOverduePending(now);

        List<Booking> bookings = bookingRepository.findByUserIdOrderByCreatedAtDesc(userId);
        if (bookings.isEmpty()) {
            return List.of();
        }

        // 2.2. Gom subFieldId & fieldId đọc theo lô (tránh N+1 query trong vòng lặp)
        Set<Long> subFieldIds = new HashSet<>();
        for (Booking booking : bookings) {
            subFieldIds.add(booking.getSubFieldId());
        }

        Map<Long, SubField> subFieldMap = new HashMap<>();
        Set<Long> fieldIds = new HashSet<>();
        for (SubField subField : subFieldRepository.findAllById(subFieldIds)) {
            subFieldMap.put(subField.getId(), subField);
            fieldIds.add(subField.getFieldId());
        }

        Map<Long, Field> fieldMap = new HashMap<>();
        for (Field field : fieldRepository.findAllById(fieldIds)) {
            fieldMap.put(field.getId(), field);
        }

        // 2.3. Ghép danh sách DTO trả về Frontend
        List<BookingSummaryResponse> result = new ArrayList<>();
        for (Booking booking : bookings) {
            SubField subField = subFieldMap.get(booking.getSubFieldId());
            Field field = subField != null ? fieldMap.get(subField.getFieldId()) : null;

            result.add(new BookingSummaryResponse(
                    booking.getBookingCode(),
                    booking.getStatus(),
                    booking.getPaymentMethod(),
                    booking.getPaymentStatus(),
                    booking.getTotalAmount(),
                    booking.getDepositAmount(),
                    booking.getPaidAmount(),
                    booking.getExpiresAt(),
                    booking.getCreatedAt(),
                    booking.getBookingDate(),
                    booking.getStartTime().format(TIME_FORMATTER),
                    booking.getEndTime().format(TIME_FORMATTER),
                    subField != null ? subField.getName() : "",
                    subField != null ? subField.getFieldType() : "",
                    field != null ? field.getId() : null,
                    field != null ? field.getName() : "Sân bóng",
                    field != null ? formatFieldAddress(field) : "",
                    field != null ? field.getCoverImage() : null
            ));
        }

        return result;
    }

    // ===== 3. HÀM PHỤ GHÉP ĐỊA CHỈ CỤM SÂN =====
    private String formatFieldAddress(Field field) {
        List<String> parts = new ArrayList<>();
        if (field.getStreetAddress() != null && !field.getStreetAddress().isBlank()) {
            parts.add(field.getStreetAddress().trim());
        }
        if (field.getWard() != null && !field.getWard().isBlank()) {
            parts.add(field.getWard().trim());
        }
        if (field.getCity() != null && !field.getCity().isBlank()) {
            parts.add(field.getCity().trim());
        }
        return String.join(", ", parts);
    }
}