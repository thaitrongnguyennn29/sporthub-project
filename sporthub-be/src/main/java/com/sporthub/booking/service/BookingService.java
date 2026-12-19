package com.sporthub.booking.service;

import com.sporthub.booking.dto.BookingResponse;
import com.sporthub.booking.dto.ConfirmBookingRequest;
import com.sporthub.booking.dto.CreateBookingRequest;
import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class BookingService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final String BOOKING_CODE_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final int BOOKING_CODE_RANDOM_LENGTH = 8;
    private static final long HOLD_SECONDS = 180; // Thời gian giữ chỗ 3 phút
    private static final SecureRandom RANDOM = new SecureRandom();

    private final BookingRepository bookingRepository;
    private final FieldRepository fieldRepository;
    private final SubFieldRepository subFieldRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final SlotLockService slotLockService;

    public BookingService(
            BookingRepository bookingRepository,
            FieldRepository fieldRepository,
            SubFieldRepository subFieldRepository,
            PricingRuleRepository pricingRuleRepository,
            SlotLockService slotLockService
    ) {
        this.bookingRepository = bookingRepository;
        this.fieldRepository = fieldRepository;
        this.subFieldRepository = subFieldRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.slotLockService = slotLockService;
    }

    // ===== 1. TẠO ĐƠN, TẠM GIỮ CHỖ 3 PHÚT (BƯỚC 3 -> BƯỚC 4) =====
    @Transactional
    public BookingResponse createBooking(CreateBookingRequest request, Long userId) {
        // 1.1. Kiểm tra sân con & cụm sân có tồn tại và đang hoạt động không
        SubField subField = subFieldRepository.findById(request.getSubFieldId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy sân con."));
        if (!"ACTIVE".equals(subField.getStatus())) {
            throw new IllegalArgumentException("Sân con này hiện tạm ngưng hoạt động.");
        }
        if (!fieldRepository.existsByIdAndIsActiveTrue(subField.getFieldId())) {
            throw new IllegalArgumentException("Cụm sân này hiện tạm ngưng hoạt động.");
        }

        // 1.2. Kiểm tra khung giá có khớp đúng cụm sân & loại sân (Sân 5/7/11) không
        PricingRule rule = pricingRuleRepository.findById(request.getPricingRuleId())
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy khung giờ áp dụng."));
        if (!Boolean.TRUE.equals(rule.getIsActive())
                || !Objects.equals(rule.getFieldId(), subField.getFieldId())
                || !Objects.equals(rule.getFieldType(), subField.getFieldType())) {
            throw new IllegalArgumentException("Khung giờ không hợp lệ với sân con đã chọn.");
        }

        // 1.3a. Chặn đặt ca đã qua giờ theo múi giờ Việt Nam
        ZonedDateTime nowVn = ZonedDateTime.now(VN_ZONE);
        if (isSlotPast(request.getBookingDate(), rule.getStartTime(), nowVn)) {
            throw new IllegalArgumentException("Khung giờ này đã qua, vui lòng chọn ca khác.");
        }

        // 1.3b. Xin khóa Redis 5 giây (chặn nhiều request bấm đặt cùng 1 ô sân tại cùng mili-giây)
        String lockToken = slotLockService.tryAcquireLock(
                subField.getId(), request.getBookingDate(), rule.getStartTime()
        );
        if (lockToken == null) {
            throw new IllegalStateException("Khung giờ này đang có người khác thao tác đặt. Vui lòng thử lại sau vài giây.");
        }

        try {
            // 1.4. Dọn đơn PENDING quá hạn của đúng ô sân này (tránh bị index uq_bookings_active_slot chặn nhầm)
            OffsetDateTime now = nowVn.toOffsetDateTime();
            bookingRepository.expireOverdueSlotBookings(
                    subField.getId(), request.getBookingDate(), rule.getStartTime(), now
            );

            // 1.5. Tự tính tổng tiền và tiền cọc ở Backend (không tin giá từ Frontend)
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
            booking.setCustomerEmail(trimToNull(request.getCustomerEmail()));
            booking.setNote(trimToNull(request.getNote()));
            booking.setTotalAmount(totalAmount);
            booking.setDepositAmount(depositAmount);
            booking.setPaidAmount(0);
            booking.setPaymentMethod(null);
            booking.setPaymentStatus("UNPAID");
            booking.setStatus("PENDING");
            booking.setExpiresAt(now.plusSeconds(HOLD_SECONDS));
            booking.setCreatedAt(now);

            // saveAndFlush ép DB kiểm tra ngay uq_bookings_active_slot -> nếu trùng ca ném 409 Conflict
            Booking saved = bookingRepository.saveAndFlush(booking);
            return toResponse(saved, Boolean.TRUE.equals(rule.getAllowPayLater()), depositPercent);
        } finally {
            slotLockService.releaseLock(
                    subField.getId(), request.getBookingDate(), rule.getStartTime(), lockToken
            );
        }
    }

    // ===== 2. XÁC NHẬN ĐƠN ĐẶT SÂN Ở BƯỚC 4 (PENDING -> CONFIRMED) =====
    // noRollbackFor = IllegalStateException để khi đơn quá hạn 3 phút vẫn lưu được trạng thái EXPIRED xuống DB
    @Transactional(noRollbackFor = IllegalStateException.class)
    public BookingResponse confirmBooking(String bookingCode, ConfirmBookingRequest request, Long userId) {
        Booking booking = findUserBooking(bookingCode, userId);
        PricingRule rule = findRuleForBooking(booking);
        boolean allowPayLater = rule != null && Boolean.TRUE.equals(rule.getAllowPayLater());
        int depositPercent = rule != null && rule.getDepositPercent() != null
                ? rule.getDepositPercent().intValue() : 30;
        String method = request.getPaymentMethod();

        // Chống bấm đúp (Idempotency): nếu đơn đã CONFIRMED với đúng phương thức đó -> trả luôn kết quả cũ
        if ("CONFIRMED".equals(booking.getStatus()) && Objects.equals(booking.getPaymentMethod(), method)) {
            return toResponse(booking, allowPayLater, depositPercent);
        }
        if (!"PENDING".equals(booking.getStatus())) {
            throw new IllegalStateException("Đơn đặt sân này không còn ở trạng thái chờ thanh toán.");
        }

        // Kiểm tra còn trong hạn giữ chỗ 3 phút hay không
        OffsetDateTime now = ZonedDateTime.now(VN_ZONE).toOffsetDateTime();
        if (booking.getExpiresAt() != null && !booking.getExpiresAt().isAfter(now)) {
            booking.setStatus("EXPIRED");
            bookingRepository.save(booking);
            throw new IllegalStateException("Đơn đặt sân đã quá hạn. Vui lòng chọn lại.");
        }

        // Chặn trình duyệt tự xác nhận thanh toán QR (QR chỉ chốt qua Webhook từ BE)
        if (!"PAY_LATER".equals(method)) {
            throw new IllegalArgumentException("Thanh toán QR được hệ thống tự động xác nhận sau khi nhận chuyển khoản.");
        }

        // Chặn khách gửi lách PAY_LATER ở khung giờ vàng
        if (!allowPayLater) {
            throw new IllegalArgumentException("Khung giờ vàng bắt buộc cọc hoặc thanh toán qua QR, không hỗ trợ trả sau.");
        }

        // Chốt đơn trả sau tại sân -> CONFIRMED (UNPAID)
        booking.setPaymentMethod("PAY_LATER");
        booking.setPaymentStatus("UNPAID");
        booking.setPaidAmount(0);
        booking.setStatus("CONFIRMED");
        booking.setConfirmedAt(now);
        booking.setExpiresAt(null); // Đã chốt đơn -> bỏ mốc đếm ngược 3 phút

        return toResponse(bookingRepository.save(booking), allowPayLater, depositPercent);
    }

    // ===== 3. HỦY GIỮ CHỖ Ở BƯỚC 4 (PENDING -> CANCELLED, NHẢ Ô TRỐNG NGAY) =====
    @Transactional
    public BookingResponse cancelBooking(String bookingCode, Long userId) {
        Booking booking = findUserBooking(bookingCode, userId);

        if ("CANCELLED".equals(booking.getStatus()) || "EXPIRED".equals(booking.getStatus())) {
            return toResponse(booking, false, 30);
        }
        if (!"PENDING".equals(booking.getStatus())) {
            throw new IllegalStateException("Đơn đã xác nhận, không thể hủy.");
        }

        booking.setStatus("CANCELLED");
        booking.setExpiresAt(null);
        return toResponse(bookingRepository.save(booking), false, 30);
    }

    // ===== 4. JOB NỀN CHẠY MỖI 3 PHÚT DỌN ĐƠN PENDING QUÁ 3 PHÚT =====
    @Scheduled(initialDelay = 180_000, fixedDelay = 180_000)
    @Transactional
    public void expireOverdueBookings() {
        OffsetDateTime now = ZonedDateTime.now(VN_ZONE).toOffsetDateTime();
        bookingRepository.expireAllOverduePending(now);
    }

    // ===== 5. CÁC HÀM PHỤ =====
    private BookingResponse toResponse(Booking b, boolean allowPayLater, int depositPercent) {
        return new BookingResponse(
                b.getBookingCode(), b.getStatus(), b.getPaymentMethod(), b.getPaymentStatus(),
                b.getTotalAmount(), b.getDepositAmount(), b.getPaidAmount(),
                b.getExpiresAt(), b.getConfirmedAt(), allowPayLater, depositPercent
        );
    }

    // Tìm đơn theo mã và kiểm tra chủ đơn (nếu đơn thuộc tài khoản đã đăng nhập)
    private Booking findUserBooking(String bookingCode, Long userId) {
        Booking booking = bookingRepository.findByBookingCode(bookingCode)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy đơn đặt sân."));
        if (booking.getUserId() != null && !Objects.equals(booking.getUserId(), userId)) {
            throw new SecurityException("Bạn không có quyền thao tác trên đơn đặt sân này.");
        }
        return booking;
    }

    private PricingRule findRuleForBooking(Booking booking) {
        SubField subField = subFieldRepository.findById(booking.getSubFieldId()).orElse(null);
        if (subField == null) return null;
        return pricingRuleRepository.findFirstByFieldIdAndFieldTypeAndStartTimeAndIsActiveTrue(
                subField.getFieldId(), subField.getFieldType(), booking.getStartTime()
        ).orElse(null);
    }

    private boolean isSlotPast(LocalDate targetDate, LocalTime startTime, ZonedDateTime nowVn) {
        LocalDate today = nowVn.toLocalDate();
        if (targetDate.isBefore(today)) return true;
        if (targetDate.isAfter(today)) return false;
        return !startTime.isAfter(nowVn.toLocalTime());
    }

    private String generateBookingCode() {
        StringBuilder code = new StringBuilder("SPH");
        for (int i = 0; i < BOOKING_CODE_RANDOM_LENGTH; i++) {
            int index = RANDOM.nextInt(BOOKING_CODE_CHARS.length());
            code.append(BOOKING_CODE_CHARS.charAt(index));
        }
        return code.toString();
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }
}