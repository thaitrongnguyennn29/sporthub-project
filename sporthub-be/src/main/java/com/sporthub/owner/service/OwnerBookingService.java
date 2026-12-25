package com.sporthub.owner.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.booking.service.BookingService;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.common.util.TextNormalizer;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.owner.dto.request.CreateOwnerBookingRequest;
import com.sporthub.owner.dto.response.OwnerBookingResponse;
import com.sporthub.field.entity.Field;
import com.sporthub.notification.service.NotificationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class OwnerBookingService {

    private final OwnerAccessService ownerAccessService;
    private final SubFieldRepository subFieldRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final BookingRepository bookingRepository;
    private final BookingService bookingService;
    private final NotificationService notificationService;

    public OwnerBookingService(
            OwnerAccessService ownerAccessService,
            SubFieldRepository subFieldRepository,
            PricingRuleRepository pricingRuleRepository,
            BookingRepository bookingRepository,
            BookingService bookingService,
            NotificationService notificationService
    ) {
        this.ownerAccessService = ownerAccessService;
        this.subFieldRepository = subFieldRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.bookingRepository = bookingRepository;
        this.bookingService = bookingService;
        this.notificationService = notificationService;
    }

    // ===== 1. LẤY DANH SÁCH ĐƠN ĐẶT CỦA 1 CƠ SỞ =====
    @Transactional(readOnly = true)
    public List<OwnerBookingResponse> getBookings(
            Long ownerId,
            Long fieldId,
            String status,
            LocalDate date,
            String q
    ) {
        ownerAccessService.verifyActiveOwner(ownerId);
        ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);

        List<SubField> subFields = subFieldRepository.findByFieldIdOrderByNameAsc(fieldId);
        if (subFields.isEmpty()) {
            return List.of();
        }

        List<Long> subFieldIds = new ArrayList<>();
        Map<Long, SubField> subFieldMap = new HashMap<>();
        for (SubField sf : subFields) {
            subFieldIds.add(sf.getId());
            subFieldMap.put(sf.getId(), sf);
        }

        String statusFilter = status == null ? "" : status.trim().toUpperCase();
        String keyword = TextNormalizer.normalize(q);
        OffsetDateTime now = ScheduleTimeUtils.nowVn().toOffsetDateTime();

        List<OwnerBookingResponse> result = new ArrayList<>();
        for (Booking booking : bookingRepository
                .findBySubFieldIdInOrderByBookingDateDescStartTimeDescCreatedAtDesc(subFieldIds)) {
            if (date != null && !date.equals(booking.getBookingDate())) {
                continue;
            }
            String effectiveStatus = ScheduleTimeUtils.resolveEffectiveBookingStatus(
                    booking.getStatus(), booking.getExpiresAt(), now
            );
            if (!matchesStatusFilter(effectiveStatus, booking.getPaymentStatus(), statusFilter)) {
                continue;
            }
            SubField sf = subFieldMap.get(booking.getSubFieldId());
            if (!keyword.isEmpty() && !matchesKeyword(booking, sf, keyword)) {
                continue;
            }
            result.add(toResponse(booking, fieldId, sf, now));
        }

        return result;
    }

    // ===== 2. CHỦ SÂN TẠO ĐƠN THỦ CÔNG (ĐT / ZALO / TẠI SÂN) =====
    @Transactional
    public OwnerBookingResponse createManualBooking(
            Long ownerId,
            Long fieldId,
            CreateOwnerBookingRequest request
    ) {
        ownerAccessService.verifyActiveOwner(ownerId);
        ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);

        SubField subField = subFieldRepository.findById(request.getSubFieldId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy sân con."));
        if (!Objects.equals(subField.getFieldId(), fieldId)) {
            throw new IllegalArgumentException("Sân con không thuộc cơ sở đang chọn.");
        }
        if ("DELETED".equals(subField.getStatus())) {
            throw new IllegalStateException("Sân con này đã bị xóa, không thể đặt.");
        }
        if (!"ACTIVE".equals(subField.getStatus())) {
            throw new IllegalStateException("Sân con này đang bảo trì, không thể đặt.");
        }

        PricingRule rule = pricingRuleRepository.findById(request.getPricingRuleId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy khung giờ áp dụng."));
        if (!Boolean.TRUE.equals(rule.getIsActive())
                || !Objects.equals(rule.getFieldId(), fieldId)
                || !Objects.equals(rule.getFieldType(), subField.getFieldType())) {
            throw new IllegalArgumentException("Khung giờ không hợp lệ với sân con đã chọn.");
        }

        Booking saved = bookingService.createManualConfirmedBooking(
                subField,
                rule,
                request.getBookingDate(),
                request.getCustomerName(),
                request.getCustomerPhone(),
                request.getNote(),
                Boolean.TRUE.equals(request.getMarkPaidNow())
        );
        return toResponse(saved, fieldId, subField, ScheduleTimeUtils.nowVn().toOffsetDateTime());
    }

    // ===== 3. XÁC NHẬN ĐÃ THU ĐỦ TIỀN TẠI SÂN =====
    @Transactional
    public OwnerBookingResponse markBookingPaid(Long ownerId, Long bookingId) {
        OwnedBooking owned = findOwnedBooking(ownerId, bookingId);
        Booking booking = owned.booking();
        SubField sf = owned.subField();

        if (!"CONFIRMED".equals(booking.getStatus())) {
            throw new IllegalStateException("Chỉ xác nhận thu tiền cho đơn ở trạng thái Đã xác nhận.");
        }
        if ("PAID".equals(booking.getPaymentStatus())) {
            throw new IllegalStateException("Đơn đặt sân này đã thanh toán đủ trước đó.");
        }

        booking.setPaidAmount(booking.getTotalAmount());
        booking.setPaymentStatus("PAID");
        return toResponse(
                bookingRepository.save(booking), sf.getFieldId(), sf, ScheduleTimeUtils.nowVn().toOffsetDateTime()
        );
    }

    // ===== 4. HỦY ĐƠN CHƯA THANH TOÁN (CHỈ MỞ CHO CONFIRMED + UNPAID) =====
    @Transactional
    public OwnerBookingResponse cancelUnpaidBooking(Long ownerId, Long bookingId) {
        OwnedBooking owned = findOwnedBooking(ownerId, bookingId);
        Booking booking = owned.booking();
        SubField sf = owned.subField();

        if (!"CONFIRMED".equals(booking.getStatus())) {
            throw new IllegalStateException("Chỉ có thể hủy đơn đang ở trạng thái Đã xác nhận.");
        }
        int paid = booking.getPaidAmount() == null ? 0 : booking.getPaidAmount();
        if (!"UNPAID".equals(booking.getPaymentStatus()) || paid > 0) {
            throw new IllegalStateException("Không thể hủy trực tiếp đơn đã phát sinh thanh toán hoặc đã thu tiền.");
        }

        booking.setStatus("CANCELLED");
        Booking saved = bookingRepository.save(booking);
        notificationService.notifyUser(
                saved.getUserId(),
                "BOOKING_CANCELLED",
                "Đơn đặt sân đã bị hủy",
                "Đơn " + saved.getBookingCode() + " tại " + owned.field().getName()
                        + " đã bị hủy. Vui lòng liên hệ chủ sân (" + owned.field().getPhone() + ") để biết thêm chi tiết.",
                "/booking/" + saved.getBookingCode()
        );
        return toResponse(saved, sf.getFieldId(), sf, ScheduleTimeUtils.nowVn().toOffsetDateTime());
    }

    // ===== 5. CÁC HÀM PHỤ TRỢ & CHUYỂN DTO =====
    private record OwnedBooking(Booking booking, SubField subField, Field field) {}

    private OwnedBooking findOwnedBooking(Long ownerId, Long bookingId) {
        ownerAccessService.verifyActiveOwner(ownerId);
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn đặt sân."));
        SubField sf = subFieldRepository.findById(booking.getSubFieldId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy sân con của đơn đặt."));
        Field field = ownerAccessService.getOwnedFieldOrThrow(ownerId, sf.getFieldId());
        return new OwnedBooking(booking, sf, field);
    }

    private boolean matchesStatusFilter(String effectiveStatus, String paymentStatus, String filter) {
        if (filter.isEmpty()) return true;
        if ("NEED_PAYMENT".equals(filter)) {
            return "CONFIRMED".equals(effectiveStatus) && !"PAID".equals(paymentStatus);
        }
        if ("CLOSED".equals(filter)) {
            return "CANCELLED".equals(effectiveStatus) || "EXPIRED".equals(effectiveStatus);
        }
        return filter.equals(effectiveStatus);
    }

    private boolean matchesKeyword(Booking booking, SubField sf, String keyword) {
        return TextNormalizer.normalize(booking.getBookingCode()).contains(keyword)
                || TextNormalizer.normalize(booking.getCustomerName()).contains(keyword)
                || TextNormalizer.normalize(booking.getCustomerPhone()).contains(keyword)
                || TextNormalizer.normalize(booking.getNote()).contains(keyword)
                || (sf != null && TextNormalizer.normalize(sf.getName()).contains(keyword));
    }

    static OwnerBookingResponse toResponse(
            Booking booking,
            Long fieldId,
            SubField sf,
            OffsetDateTime now
    ) {
        int total = booking.getTotalAmount() == null ? 0 : booking.getTotalAmount();
        int paid = booking.getPaidAmount() == null ? 0 : booking.getPaidAmount();
        int deposit = booking.getDepositAmount() == null ? 0 : booking.getDepositAmount();
        String effectiveStatus = ScheduleTimeUtils.resolveEffectiveBookingStatus(
                booking.getStatus(), booking.getExpiresAt(), now
        );
        int remaining = "CONFIRMED".equals(effectiveStatus) ? Math.max(0, total - paid) : 0;
        boolean isManual = booking.getUserId() == null
                && "PAY_LATER".equals(booking.getPaymentMethod())
                && deposit == 0;

        return new OwnerBookingResponse(
                booking.getId(),
                booking.getBookingCode(),
                fieldId,
                booking.getSubFieldId(),
                sf == null ? "Sân con" : sf.getName(),
                sf == null ? "" : sf.getFieldType(),
                booking.getBookingDate(),
                ScheduleTimeUtils.formatTime(booking.getStartTime()),
                ScheduleTimeUtils.formatTime(booking.getEndTime()),
                booking.getCustomerName(),
                booking.getCustomerPhone(),
                booking.getCustomerEmail(),
                booking.getNote(),
                isManual,
                total,
                deposit,
                paid,
                remaining,
                booking.getPaymentMethod(),
                booking.getPaymentStatus(),
                effectiveStatus,
                booking.getExpiresAt(),
                booking.getCreatedAt(),
                booking.getConfirmedAt()
        );
    }
}