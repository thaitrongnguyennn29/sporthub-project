package com.sporthub.booking.service;

import com.sporthub.booking.dto.BookingResponse;
import com.sporthub.booking.dto.ConfirmBookingRequest;
import com.sporthub.booking.dto.CreateBookingRequest;
import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.booking.event.BookingConfirmedEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.AccessDeniedException;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZonedDateTime;
import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class BookingService {

    private static final String BOOKING_CODE_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final int BOOKING_CODE_RANDOM_LENGTH = 8;
    private static final long HOLD_SECONDS = 180; // Thời gian giữ chỗ 3 phút
    private static final int MAX_ADVANCE_BOOKING_DAYS = 7; // Chỉ cho đặt trực tuyến hôm nay + 7 ngày tới
    private static final long MIN_CANCEL_HOURS_BEFORE_START = 3; // Hủy đơn trả sau trước giờ đá tối thiểu 3 giờ
    private static final SecureRandom RANDOM = new SecureRandom();

    private final BookingRepository bookingRepository;
    private final FieldRepository fieldRepository;
    private final SubFieldRepository subFieldRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final SlotLockService slotLockService;
    private final ApplicationEventPublisher eventPublisher;
    private final NotificationService notificationService;

    public BookingService(
            BookingRepository bookingRepository,
            FieldRepository fieldRepository,
            SubFieldRepository subFieldRepository,
            PricingRuleRepository pricingRuleRepository,
            SlotLockService slotLockService,
            ApplicationEventPublisher eventPublisher,
            NotificationService notificationService
    ) {
        this.bookingRepository = bookingRepository;
        this.fieldRepository = fieldRepository;
        this.subFieldRepository = subFieldRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.slotLockService = slotLockService;
        this.eventPublisher = eventPublisher;
        this.notificationService = notificationService;
    }

    // ===== 1. TẠO ĐƠN, TẠM GIỮ CHỖ 3 PHÚT (BƯỚC 3 -> BƯỚC 4) =====
    @Transactional
    public BookingResponse createBooking(CreateBookingRequest request, Long userId) {
        SubField subField = subFieldRepository.findById(request.getSubFieldId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy sân con."));
        if (!"ACTIVE".equals(subField.getStatus())) {
            throw new IllegalArgumentException("Sân con này hiện tạm ngưng hoạt động.");
        }
        if (!fieldRepository.existsByIdAndStatus(subField.getFieldId(), "ACTIVE")) {
            throw new IllegalArgumentException("Cụm sân này hiện tạm ngưng hoạt động.");
        }

        PricingRule rule = pricingRuleRepository.findById(request.getPricingRuleId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy khung giờ áp dụng."));
        if (!Boolean.TRUE.equals(rule.getIsActive())
                || !Objects.equals(rule.getFieldId(), subField.getFieldId())
                || !Objects.equals(rule.getFieldType(), subField.getFieldType())) {
            throw new IllegalArgumentException("Khung giờ không hợp lệ với sân con đã chọn.");
        }

        ZonedDateTime nowVn = ScheduleTimeUtils.nowVn();
        if (ScheduleTimeUtils.isSlotPast(request.getBookingDate(), rule.getStartTime(), nowVn)) {
            throw new IllegalArgumentException("Khung giờ này đã qua, vui lòng chọn ca khác.");
        }

        LocalDate maxBookingDate = nowVn.toLocalDate().plusDays(MAX_ADVANCE_BOOKING_DAYS);
        if (request.getBookingDate().isAfter(maxBookingDate)) {
            throw new IllegalArgumentException(
                    "Hệ thống chỉ hỗ trợ đặt trực tuyến trước tối đa " + MAX_ADVANCE_BOOKING_DAYS
                            + " ngày. Vui lòng liên hệ trực tiếp chủ sân nếu cần đặt xa hơn."
            );
        }

        OffsetDateTime now = nowVn.toOffsetDateTime();
        int totalAmount = rule.getPrice();
        int depositPercent = rule.getDepositPercent() != null ? rule.getDepositPercent().intValue() : 30;
        int depositAmount = (int) (Math.round((totalAmount * depositPercent) / 100.0 / 1000.0) * 1000);

        Booking booking = new Booking();
        booking.setBookingCode(generateBookingCode());
        booking.setSubFieldId(subField.getId());
        booking.setUserId(userId); // NULL nếu khách vãng lai
        booking.setBookingDate(request.getBookingDate());
        booking.setStartTime(rule.getStartTime());
        booking.setEndTime(rule.getEndTime());
        booking.setCustomerName(request.getCustomerName().trim());
        booking.setCustomerPhone(request.getCustomerPhone().trim());
        booking.setCustomerEmail(ScheduleTimeUtils.trimToNull(request.getCustomerEmail()));
        booking.setNote(ScheduleTimeUtils.trimToNull(request.getNote()));
        booking.setTotalAmount(totalAmount);
        booking.setDepositAmount(depositAmount);
        booking.setPaidAmount(0);
        booking.setPaymentMethod(null);
        booking.setPaymentStatus("UNPAID");
        booking.setStatus("PENDING");
        booking.setExpiresAt(now.plusSeconds(HOLD_SECONDS));
        booking.setCreatedAt(now);

        Booking saved = saveWithSlotLock(subField.getId(), request.getBookingDate(), rule.getStartTime(), booking, now);
        return toResponse(saved, Boolean.TRUE.equals(rule.getAllowPayLater()), depositPercent);
    }

    // ===== 1B. CHỦ SÂN TẠO ĐƠN THỦ CÔNG (ĐT / ZALO / TẠI SÂN — DÙNG CHUNG KHÓA REDIS & SINH MÃ) =====
    @Transactional
    public Booking createManualConfirmedBooking(
            SubField subField,
            PricingRule rule,
            LocalDate bookingDate,
            String customerName,
            String customerPhone,
            String note,
            boolean markPaidNow
    ) {
        ZonedDateTime nowVn = ScheduleTimeUtils.nowVn();
        if (ScheduleTimeUtils.isSlotPast(bookingDate, rule.getStartTime(), nowVn)) {
            throw new IllegalArgumentException("Khung giờ này đã qua, vui lòng chọn ca khác.");
        }

        OffsetDateTime now = nowVn.toOffsetDateTime();
        int totalAmount = rule.getPrice() == null ? 0 : rule.getPrice();

        Booking booking = new Booking();
        booking.setBookingCode(generateBookingCode());
        booking.setSubFieldId(subField.getId());
        booking.setUserId(null); // Đơn đặt ngoài (ĐT / Zalo / tại sân)
        booking.setBookingDate(bookingDate);
        booking.setStartTime(rule.getStartTime());
        booking.setEndTime(rule.getEndTime());
        booking.setCustomerName(customerName.trim());
        booking.setCustomerPhone(customerPhone.trim());
        booking.setCustomerEmail(null);
        booking.setNote(ScheduleTimeUtils.trimToNull(note));
        booking.setTotalAmount(totalAmount);
        booking.setDepositAmount(0);
        booking.setPaidAmount(markPaidNow ? totalAmount : 0);
        booking.setPaymentMethod("PAY_LATER");
        booking.setPaymentStatus(markPaidNow ? "PAID" : "UNPAID");
        booking.setStatus("CONFIRMED");
        booking.setExpiresAt(null);
        booking.setConfirmedAt(now);
        booking.setCreatedAt(now);

        return saveWithSlotLock(subField.getId(), bookingDate, rule.getStartTime(), booking, now);
    }

    // ===== 2. XÁC NHẬN ĐƠN ĐẶT SÂN Ở BƯỚC 4 (PENDING -> CONFIRMED) =====
    @Transactional(noRollbackFor = IllegalStateException.class)
    public BookingResponse confirmBooking(String bookingCode, ConfirmBookingRequest request, Long userId) {
        Booking booking = findUserBooking(bookingCode, userId);
        PricingRule rule = findRuleForBooking(booking);
        boolean allowPayLater = rule != null && Boolean.TRUE.equals(rule.getAllowPayLater());
        int depositPercent = rule != null && rule.getDepositPercent() != null
                ? rule.getDepositPercent().intValue() : 30;
        String method = request.getPaymentMethod();

        if ("CONFIRMED".equals(booking.getStatus()) && Objects.equals(booking.getPaymentMethod(), method)) {
            return toResponse(booking, allowPayLater, depositPercent);
        }
        if (!"PENDING".equals(booking.getStatus())) {
            throw new IllegalStateException("Đơn đặt sân này không còn ở trạng thái chờ thanh toán.");
        }

        OffsetDateTime now = ScheduleTimeUtils.nowVn().toOffsetDateTime();
        if (booking.getExpiresAt() != null && !booking.getExpiresAt().isAfter(now)) {
            booking.setStatus("EXPIRED");
            bookingRepository.save(booking);
            throw new IllegalStateException("Đơn đặt sân đã quá hạn. Vui lòng chọn lại.");
        }

        if (!"PAY_LATER".equals(method)) {
            throw new IllegalArgumentException("Thanh toán QR được hệ thống tự động xác nhận sau khi nhận chuyển khoản.");
        }
        if (!allowPayLater) {
            throw new IllegalArgumentException("Khung giờ vàng bắt buộc cọc hoặc thanh toán qua QR, không hỗ trợ trả sau.");
        }

        booking.setPaymentMethod("PAY_LATER");
        booking.setPaymentStatus("UNPAID");
        booking.setPaidAmount(0);
        booking.setStatus("CONFIRMED");
        booking.setConfirmedAt(now);
        booking.setExpiresAt(null);

        Booking saved = bookingRepository.save(booking);
        eventPublisher.publishEvent(new BookingConfirmedEvent(saved.getId()));
        return toResponse(saved, allowPayLater, depositPercent);
    }

    // ===== 3. HỦY GIỮ CHỖ (PENDING) HOẶC HỦY ĐƠN TRẢ SAU TRƯỚC GIỜ ĐÁ >= 3 GIỜ =====
    @Transactional
    public BookingResponse cancelBooking(String bookingCode, Long userId) {
        Booking booking = findUserBooking(bookingCode, userId);

        if ("CANCELLED".equals(booking.getStatus()) || "EXPIRED".equals(booking.getStatus())) {
            return toResponse(booking, false, 30);
        }

        if ("PENDING".equals(booking.getStatus())) {
            booking.setStatus("CANCELLED");
            booking.setExpiresAt(null);
            return toResponse(bookingRepository.save(booking), false, 30);
        }

        if (!"CONFIRMED".equals(booking.getStatus())) {
            throw new IllegalStateException("Đơn đặt sân này không thể hủy.");
        }

        // Chặn hủy ẩn danh đơn thủ công do Chủ sân tự ghi nhận (userId = null, depositAmount = 0)
        int deposit = booking.getDepositAmount() == null ? 0 : booking.getDepositAmount();
        if (booking.getUserId() == null && deposit == 0) {
            throw new IllegalStateException(
                    "Đơn đặt trực tiếp tại sân không hỗ trợ hủy trực tuyến. Vui lòng liên hệ chủ sân."
            );
        }

        int paid = booking.getPaidAmount() == null ? 0 : booking.getPaidAmount();
        if (!"PAY_LATER".equals(booking.getPaymentMethod())
                || !"UNPAID".equals(booking.getPaymentStatus())
                || paid > 0) {
            throw new IllegalStateException(
                    "Đơn đã phát sinh cọc hoặc thanh toán trực tuyến không hỗ trợ hủy trực tuyến. Vui lòng liên hệ chủ sân."
            );
        }

        ZonedDateTime nowVn = ScheduleTimeUtils.nowVn();
        ZonedDateTime slotStartVn = ZonedDateTime.of(
                booking.getBookingDate(), booking.getStartTime(), ScheduleTimeUtils.VN_ZONE
        );
        if (nowVn.plusHours(MIN_CANCEL_HOURS_BEFORE_START).isAfter(slotStartVn)) {
            throw new IllegalStateException(
                    "Chỉ hỗ trợ hủy đơn trước giờ đá tối thiểu " + MIN_CANCEL_HOURS_BEFORE_START
                            + " giờ. Vui lòng liên hệ trực tiếp chủ sân."
            );
        }

        booking.setStatus("CANCELLED");
        booking.setExpiresAt(null);
        Booking saved = bookingRepository.save(booking);
        notifyOwnerBookingCancelled(saved);
        return toResponse(saved, false, 30);
    }

    // ===== 4. JOB NỀN CHẠY MỖI 3 PHÚT DỌN ĐƠN PENDING QUÁ 3 PHÚT =====
    @Scheduled(initialDelay = 180_000, fixedDelay = 180_000)
    @Transactional
    public void expireOverdueBookings() {
        OffsetDateTime now = ScheduleTimeUtils.nowVn().toOffsetDateTime();
        bookingRepository.expireAllOverduePending(now);
    }

    // ===== 5. CÁC HÀM PHỤ =====
    // Hàm dùng chung khóa Redis 5 giây -> dọn PENDING quá hạn -> lưu đơn ép kiểm tra trùng ca
    private Booking saveWithSlotLock(
            Long subFieldId,
            LocalDate bookingDate,
            LocalTime startTime,
            Booking booking,
            OffsetDateTime now
    ) {
        String lockToken = slotLockService.tryAcquireLock(subFieldId, bookingDate, startTime);
        if (lockToken == null) {
            throw new IllegalStateException(
                    "Khung giờ này đang có người khác thao tác đặt. Vui lòng thử lại sau vài giây."
            );
        }
        try {
            bookingRepository.expireOverdueSlotBookings(subFieldId, bookingDate, startTime, now);
            return bookingRepository.saveAndFlush(booking);
        } finally {
            slotLockService.releaseLock(subFieldId, bookingDate, startTime, lockToken);
        }
    }

    private BookingResponse toResponse(Booking b, boolean allowPayLater, int depositPercent) {
        return new BookingResponse(
                b.getBookingCode(), b.getStatus(), b.getPaymentMethod(), b.getPaymentStatus(),
                b.getTotalAmount(), b.getDepositAmount(), b.getPaidAmount(),
                b.getExpiresAt(), b.getConfirmedAt(), allowPayLater, depositPercent
        );
    }

    private Booking findUserBooking(String bookingCode, Long userId) {
        Booking booking = bookingRepository.findByBookingCode(bookingCode)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn đặt sân."));
        if (booking.getUserId() != null && !Objects.equals(booking.getUserId(), userId)) {
            throw new AccessDeniedException("Bạn không có quyền thao tác trên đơn đặt sân này.");
        }
        return booking;
    }

    private void notifyOwnerBookingCancelled(Booking booking) {
        SubField subField = subFieldRepository.findById(booking.getSubFieldId()).orElse(null);
        if (subField == null) return;
        Field field = fieldRepository.findById(subField.getFieldId()).orElse(null);
        if (field == null) return;

        String playDate = ScheduleTimeUtils.formatDate(booking.getBookingDate());
        String timeRange = ScheduleTimeUtils.formatTime(booking.getStartTime())
                + "–" + ScheduleTimeUtils.formatTime(booking.getEndTime());

        notificationService.notifyUser(
                field.getOwnerId(),
                "BOOKING_CANCELLED",
                "Khách hủy đơn " + booking.getBookingCode(),
                booking.getCustomerName() + " đã hủy đơn " + subField.getName()
                        + " (" + field.getName() + ") ngày " + playDate + " lúc " + timeRange
                        + ". Khung giờ đã được mở lại.",
                "/owner/schedule?view=bookings&status=CLOSED"
        );
    }

    private PricingRule findRuleForBooking(Booking booking) {
        SubField subField = subFieldRepository.findById(booking.getSubFieldId()).orElse(null);
        if (subField == null) return null;
        return pricingRuleRepository.findFirstByFieldIdAndFieldTypeAndStartTimeAndIsActiveTrue(
                subField.getFieldId(), subField.getFieldType(), booking.getStartTime()
        ).orElse(null);
    }

    private String generateBookingCode() {
        StringBuilder code = new StringBuilder("SPH");
        for (int i = 0; i < BOOKING_CODE_RANDOM_LENGTH; i++) {
            int index = RANDOM.nextInt(BOOKING_CODE_CHARS.length());
            code.append(BOOKING_CODE_CHARS.charAt(index));
        }
        return code.toString();
    }
}