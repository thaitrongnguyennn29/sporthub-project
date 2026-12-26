package com.sporthub.payment.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.event.BookingConfirmedEvent;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.payment.dto.PaymentWebhookRequest;
import com.sporthub.payment.dto.PaymentWebhookResponse;
import com.sporthub.payment.entity.PaymentTransaction;
import com.sporthub.payment.repository.PaymentTransactionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class PaymentService {

    // Tách mã đơn đặt sân (định dạng SPH + 8 ký tự chữ/số, VD: SPH7K4M9P2X) từ nội dung chuyển khoản
    private static final Pattern BOOKING_CODE_PATTERN =
            Pattern.compile("\\bSPH[A-Z0-9]{8}\\b", Pattern.CASE_INSENSITIVE);

    private final BookingRepository bookingRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final NotificationService notificationService;
    private final String webhookSecret;

    public PaymentService(
            BookingRepository bookingRepository,
            PaymentTransactionRepository paymentTransactionRepository,
            ApplicationEventPublisher eventPublisher,
            NotificationService notificationService,
            @Value("${app.payment.webhook-secret}") String webhookSecret
    ) {
        this.bookingRepository = bookingRepository;
        this.paymentTransactionRepository = paymentTransactionRepository;
        this.eventPublisher = eventPublisher;
        this.notificationService = notificationService;
        this.webhookSecret = webhookSecret;
    }

    // ===== 1. XỬ LÝ WEBHOOK BÁO CÓ TỪ NGÂN HÀNG / POSTMAN =====
    @Transactional
    public PaymentWebhookResponse processWebhook(String secretHeader, PaymentWebhookRequest request) {
        // 1.1. Xác thực key trong header X-Webhook-Secret (sai -> 401 Unauthorized)
        verifyWebhookSecret(secretHeader);

        String transactionRef = request.getTransactionRef().trim();
        String rawContent = request.getContent().trim();
        int receivedAmount = request.getAmount();
        OffsetDateTime now = ScheduleTimeUtils.nowVn().toOffsetDateTime();

        // 1.2. Chống xử lý trùng nếu ngân hàng gửi lặp lại cùng mã giao dịch
        if (paymentTransactionRepository.existsByTransactionRef(transactionRef)) {
            return new PaymentWebhookResponse(
                    "DUPLICATE_IGNORED",
                    "Mã giao dịch này đã được xử lý trước đó.",
                    null, null, null, null
            );
        }

        // 1.3. Tách mã đơn SPH... từ nội dung chuyển khoản và tìm trong bảng bookings
        String bookingCode = extractBookingCode(rawContent);
        Optional<Booking> bookingOpt = bookingCode != null
                ? bookingRepository.findByBookingCode(bookingCode)
                : Optional.empty();

        if (bookingOpt.isEmpty()) {
            return handleAbnormalWebhook(
                    null, bookingCode, transactionRef, receivedAmount, rawContent, now,
                    "BOOKING_NOT_FOUND",
                    "Giao dịch chuyển khoản sai mã đơn",
                    "Giao dịch " + transactionRef + " (" + ScheduleTimeUtils.formatVnd(receivedAmount)
                            + ") không khớp mã đơn đặt sân nào.",
                    "Đã lưu giao dịch nhưng không tìm thấy đơn đặt sân khớp với nội dung chuyển khoản."
            );
        }

        Booking booking = bookingOpt.get();

        // 1.4. Nếu đơn PENDING đã quá 3 phút (job nền chưa kịp quét) -> chuyển sang EXPIRED ngay
        if ("PENDING".equals(booking.getStatus())
                && booking.getExpiresAt() != null
                && !booking.getExpiresAt().isAfter(now)) {
            booking.setStatus("EXPIRED");
            bookingRepository.save(booking);
        }

        if (!"PENDING".equals(booking.getStatus())) {
            return handleAbnormalWebhook(
                    booking, booking.getBookingCode(), transactionRef, receivedAmount, rawContent, now,
                    "BOOKING_NOT_PENDING",
                    "Giao dịch vào đơn đã đóng / hết hạn",
                    "Giao dịch " + transactionRef + " (" + ScheduleTimeUtils.formatVnd(receivedAmount)
                            + ") cho đơn " + booking.getBookingCode()
                            + " nhưng đơn đang ở trạng thái " + booking.getStatus() + ".",
                    "Đã lưu giao dịch đối soát, nhưng đơn không còn ở trạng thái chờ thanh toán."
            );
        }

        // 1.5. Đối soát số tiền thực nhận với tiền cọc tối thiểu
        if (receivedAmount < booking.getDepositAmount()) {
            return handleAbnormalWebhook(
                    booking, booking.getBookingCode(), transactionRef, receivedAmount, rawContent, now,
                    "INSUFFICIENT_AMOUNT",
                    "Giao dịch chuyển khoản thiếu tiền cọc",
                    "Giao dịch " + transactionRef + " của đơn " + booking.getBookingCode()
                            + " nhận " + ScheduleTimeUtils.formatVnd(receivedAmount) + ", chưa đủ cọc "
                            + ScheduleTimeUtils.formatVnd(booking.getDepositAmount()) + ".",
                    "Số tiền chuyển khoản chưa đủ tiền cọc tối thiểu (" + booking.getDepositAmount() + "đ)."
            );
        }

        // 1.6. Đủ tiền -> chốt đơn CONFIRMED (đủ 100% -> QR_FULL/PAID; đủ cọc -> QR_DEPOSIT/PARTIALLY_PAID)
        if (receivedAmount >= booking.getTotalAmount()) {
            booking.setPaymentMethod("QR_FULL");
            booking.setPaymentStatus("PAID");
            booking.setPaidAmount(booking.getTotalAmount()); // Giữ paid_amount <= total_amount theo ràng buộc DB
        } else {
            booking.setPaymentMethod("QR_DEPOSIT");
            booking.setPaymentStatus("PARTIALLY_PAID");
            booking.setPaidAmount(receivedAmount);
        }

        booking.setStatus("CONFIRMED");
        booking.setConfirmedAt(now);
        booking.setExpiresAt(null);
        bookingRepository.save(booking);
        saveTransaction(booking.getId(), booking.getBookingCode(), transactionRef, receivedAmount, rawContent, "CONFIRMED", now);
        eventPublisher.publishEvent(new BookingConfirmedEvent(booking.getId()));

        int overpaidAmount = receivedAmount - booking.getTotalAmount();
        if (overpaidAmount > 0) {
            notifyAbnormalTransaction(
                    "Khách chuyển khoản dư tiền",
                    "Đơn " + booking.getBookingCode() + " đã chốt nhưng giao dịch " + transactionRef
                            + " chuyển dư " + ScheduleTimeUtils.formatVnd(overpaidAmount) + ", cần đối soát hoàn lại."
            );
        }
        String message = overpaidAmount > 0
                ? "Xác nhận thanh toán QR thành công (khách chuyển dư " + overpaidAmount + "đ, cần đối soát hoàn lại)."
                : "Xác nhận thanh toán QR và chốt đơn thành công.";

        return new PaymentWebhookResponse(
                "CONFIRMED",
                message,
                booking.getBookingCode(),
                booking.getStatus(),
                booking.getPaymentStatus(),
                booking.getPaidAmount()
        );
    }

    // ===== 2. CÁC HÀM PHỤ =====
    private PaymentWebhookResponse handleAbnormalWebhook(
            Booking booking,
            String bookingCode,
            String transactionRef,
            int receivedAmount,
            String rawContent,
            OffsetDateTime now,
            String txStatus,
            String notifyTitle,
            String notifyMessage,
            String responseMessage
    ) {
        Long bookingId = booking != null ? booking.getId() : null;
        saveTransaction(bookingId, bookingCode, transactionRef, receivedAmount, rawContent, txStatus, now);
        notifyAbnormalTransaction(notifyTitle, notifyMessage);
        return new PaymentWebhookResponse(
                txStatus,
                responseMessage,
                bookingCode,
                booking != null ? booking.getStatus() : null,
                booking != null ? booking.getPaymentStatus() : null,
                booking != null ? booking.getPaidAmount() : null
        );
    }

    private void verifyWebhookSecret(String secretHeader) {
        if (secretHeader == null || secretHeader.isBlank() || webhookSecret == null || webhookSecret.isBlank()) {
            throw new SecurityException("Thiếu hoặc sai khóa xác thực Webhook.");
        }
        boolean matched = MessageDigest.isEqual(
                secretHeader.trim().getBytes(StandardCharsets.UTF_8),
                webhookSecret.trim().getBytes(StandardCharsets.UTF_8)
        );
        if (!matched) {
            throw new SecurityException("Thiếu hoặc sai khóa xác thực Webhook.");
        }
    }

    private String extractBookingCode(String content) {
        Matcher matcher = BOOKING_CODE_PATTERN.matcher(content);
        if (matcher.find()) {
            return matcher.group().toUpperCase();
        }
        return null;
    }

    private void notifyAbnormalTransaction(String title, String message) {
        notificationService.notifyAllAdmins(
                "ADMIN_TX_ABNORMAL",
                title,
                message,
                "/admin/transactions?status=ABNORMAL"
        );
    }

    private void saveTransaction(
            Long bookingId,
            String bookingCode,
            String transactionRef,
            int amount,
            String content,
            String status,
            OffsetDateTime receivedAt
    ) {
        PaymentTransaction tx = new PaymentTransaction();
        tx.setBookingId(bookingId);
        tx.setBookingCode(bookingCode);
        tx.setTransactionRef(transactionRef);
        tx.setAmount(amount);
        tx.setContent(content);
        tx.setStatus(status);
        tx.setReceivedAt(receivedAt);
        paymentTransactionRepository.save(tx);
    }
}