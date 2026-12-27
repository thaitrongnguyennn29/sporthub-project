package com.sporthub.booking.service;

import com.sporthub.booking.dto.BookingDetailResponse;
import com.sporthub.booking.dto.BookingSummaryResponse;
import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.AccessDeniedException;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Set;

@Service
public class BookingDetailService {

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

    // ===== 1. LẤY CHI TIẾT 1 ĐƠN ĐẶT SÂN THEO MÃ (TRANG /booking/:bookingCode) =====
    @Transactional
    public BookingDetailResponse getBookingDetail(String bookingCode, Long userId) {
        Booking booking = bookingRepository.findByBookingCode(bookingCode)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn đặt sân."));
        if (booking.getUserId() != null && !Objects.equals(booking.getUserId(), userId)) {
            throw new AccessDeniedException("Bạn không có quyền xem đơn đặt sân này.");
        }

        // Nếu đơn PENDING vừa quá 3 phút mà job nền chưa kịp quét -> đổi sang EXPIRED ngay
        OffsetDateTime now = ScheduleTimeUtils.nowVn().toOffsetDateTime();
        String effectiveStatus = ScheduleTimeUtils.resolveEffectiveBookingStatus(
                booking.getStatus(), booking.getExpiresAt(), now
        );
        if (!effectiveStatus.equals(booking.getStatus())) {
            booking.setStatus(effectiveStatus);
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
                ScheduleTimeUtils.formatTime(booking.getStartTime()),
                ScheduleTimeUtils.formatTime(booking.getEndTime()),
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
                FieldService.formatFullAddress(field),
                field.getPhone(),
                field.getCoverImage(),
                field.getGoogleMapsUrl()
        );
    }

    // ===== 2. LẤY DANH SÁCH LỊCH SỬ ĐẶT SÂN CỦA TÀI KHOẢN HIỆN TẠI (GET /api/bookings/me) =====
    @Transactional
    public List<BookingSummaryResponse> getMyBookings(Long userId) {
        OffsetDateTime now = ScheduleTimeUtils.nowVn().toOffsetDateTime();
        bookingRepository.expireAllOverduePending(now);

        List<Booking> bookings = bookingRepository.findByUserIdOrderByCreatedAtDesc(userId);
        if (bookings.isEmpty()) {
            return List.of();
        }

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
                    ScheduleTimeUtils.formatTime(booking.getStartTime()),
                    ScheduleTimeUtils.formatTime(booking.getEndTime()),
                    subField != null ? subField.getName() : "",
                    subField != null ? subField.getFieldType() : "",
                    field != null ? field.getId() : null,
                    field != null ? field.getName() : "Sân bóng",
                    field != null ? FieldService.formatFullAddress(field) : "",
                    field != null ? field.getPhone() : null,
                    field != null ? field.getCoverImage() : null
            ));
        }

        return result;
    }
}