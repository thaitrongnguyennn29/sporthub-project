package com.sporthub.mail.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.event.BookingConfirmedEvent;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.util.HtmlUtils;

import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Component
public class BookingMailListener {

    private static final Logger log = LoggerFactory.getLogger(BookingMailListener.class);
    private static final DateTimeFormatter VN_DATE_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Locale VN_LOCALE = Locale.forLanguageTag("vi-VN");

    private final BookingRepository bookingRepository;
    private final SubFieldRepository subFieldRepository;
    private final FieldRepository fieldRepository;
    private final MailService mailService;

    public BookingMailListener(
            BookingRepository bookingRepository,
            SubFieldRepository subFieldRepository,
            FieldRepository fieldRepository,
            MailService mailService
    ) {
        this.bookingRepository = bookingRepository;
        this.subFieldRepository = subFieldRepository;
        this.fieldRepository = fieldRepository;
        this.mailService = mailService;
    }

    // ===== 1. LẮNG NGHE ĐƠN ĐÃ CHỐT (CHẠY NỀN SAU KHI POSTGRESQL COMMIT) =====
    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleBookingConfirmed(BookingConfirmedEvent event) {
        try {
            Booking booking = bookingRepository.findById(event.bookingId()).orElse(null);
            if (booking == null) return;

            // Chỉ gửi khi đơn có email (trống thì bỏ qua)
            String recipientEmail = booking.getCustomerEmail();
            if (recipientEmail == null || recipientEmail.isBlank()) return;

            SubField subField = subFieldRepository.findById(booking.getSubFieldId()).orElse(null);
            if (subField == null) return;
            Field field = fieldRepository.findById(subField.getFieldId()).orElse(null);
            if (field == null) return;

            String subject = "[SPORTHUB] Xác nhận đặt sân thành công - Mã đơn " + booking.getBookingCode();
            mailService.sendHtmlEmail(recipientEmail, subject, buildConfirmationHtml(booking, subField, field));
        } catch (Exception e) {
            log.error("Lỗi xử lý gửi email cho bookingId={}: {}", event.bookingId(), e.getMessage(), e);
        }
    }

    // ===== 2. DỰNG EMAIL HTML GỌN SẠCH =====
    private String buildConfirmationHtml(Booking booking, SubField subField, Field field) {
        int totalAmount = booking.getTotalAmount() != null ? booking.getTotalAmount() : 0;
        int paidAmount = booking.getPaidAmount() != null ? booking.getPaidAmount() : 0;
        int remainingAmount = Math.max(0, totalAmount - paidAmount);

        String timeRange = ScheduleTimeUtils.formatTime(booking.getStartTime())
                + " – " + ScheduleTimeUtils.formatTime(booking.getEndTime());

        PaymentBadge paymentBadge = resolvePaymentBadge(booking.getPaymentStatus());

        StringBuilder rows = new StringBuilder();
        rows.append(detailRow("Cụm sân", field.getName(), true, true));
        rows.append(detailRow("Địa chỉ", FieldService.formatFullAddress(field), false, true));
        rows.append(detailRow("Hotline sân", field.getPhone(), false, true));
        rows.append(detailRow("Sân con", subField.getName() + " (" + subField.getFieldType() + ")", true, true));
        rows.append(detailRow("Ngày thi đấu", formatVietnameseDate(booking.getBookingDate()), true, true));
        rows.append(detailRow("Khung giờ", timeRange, true, true));

        boolean hasNote = booking.getNote() != null && !booking.getNote().isBlank();
        rows.append(detailRow("Số điện thoại", booking.getCustomerPhone(), false, hasNote));
        if (hasNote) {
            rows.append(detailRow("Ghi chú", booking.getNote(), false, false));
        }

        String mapsUrl = field.getGoogleMapsUrl();
        String mapsButton = (mapsUrl != null && (mapsUrl.startsWith("http://") || mapsUrl.startsWith("https://")))
                ? "<div style=\"margin-top:22px;text-align:center;\">"
                  + "<a href=\"" + escape(mapsUrl) + "\" target=\"_blank\" "
                  + "style=\"display:inline-block;background:#295A50;color:#FFFFFF;text-decoration:none;"
                  + "font-weight:700;font-size:14px;line-height:18px;padding:13px 26px;border-radius:10px;\">"
                  + "Xem chỉ đường trên Google Maps</a></div>"
                : "";

        String template = """
                <!DOCTYPE html>
                <html lang="vi">
                <body style="margin:0;padding:24px 12px;background:#F6FAF7;font-family:Arial,Helvetica,sans-serif;color:#252C29;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid #CFE5DA;border-radius:16px;overflow:hidden;">
                    <tr>
                      <td style="background:#0E241F;padding:24px 28px;text-align:center;border-bottom:3px solid #D8B866;">
                        <div style="font-size:24px;font-weight:800;letter-spacing:2px;color:#D8B866;">SPORTHUB</div>
                        <div style="margin-top:8px;font-size:18px;font-weight:700;color:#FFFFFF;">Xác nhận đặt sân thành công</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:24px 28px;">
                        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;">
                          Xin chào <strong>{{customerName}}</strong>, đơn đặt sân của bạn đã được xác nhận. Vui lòng xuất trình mã đơn khi đến nhận sân.
                        </p>

                        <div style="background:#F6FAF7;border:1px solid #CFE5DA;border-radius:12px;padding:16px 20px;margin-bottom:20px;text-align:center;">
                          <div style="font-size:11px;font-weight:700;color:#52645B;text-transform:uppercase;letter-spacing:1px;">Mã đơn đặt sân</div>
                          <div style="margin-top:4px;font-size:22px;font-weight:800;color:#18382D;letter-spacing:1px;">{{bookingCode}}</div>
                          <div style="margin-top:10px;">
                            <span style="display:inline-block;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:700;line-height:1.2;{{paymentBadgeStyle}}">{{paymentLabel}}</span>
                          </div>
                        </div>

                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                          {{detailsRows}}
                        </table>

                        <div style="margin-top:18px;padding:16px 20px;background:#F6FAF7;border:1px solid #CFE5DA;border-radius:12px;">
                          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                            <tr>
                              <td style="padding:0 12px 8px 0;color:#52645B;font-size:14px;">Tổng tiền sân</td>
                              <td style="padding:0 0 8px 0;color:#252C29;font-size:14px;font-weight:700;text-align:right;white-space:nowrap;">{{totalAmount}}</td>
                            </tr>
                            <tr>
                              <td style="padding:0 12px 12px 0;color:#52645B;font-size:14px;">Đã thanh toán</td>
                              <td style="padding:0 0 12px 0;color:#295A50;font-size:14px;font-weight:700;text-align:right;white-space:nowrap;">{{paidAmount}}</td>
                            </tr>
                            <tr>
                              <td style="padding:12px 12px 0 0;border-top:1px solid #CFE5DA;color:#18382D;font-size:15px;font-weight:700;">Còn lại tại sân</td>
                              <td style="padding:12px 0 0 0;border-top:1px solid #CFE5DA;color:#18382D;font-size:17px;font-weight:800;text-align:right;white-space:nowrap;">{{remainingAmount}}</td>
                            </tr>
                          </table>
                        </div>

                        {{mapsButton}}
                      </td>
                    </tr>
                    <tr>
                      <td style="background:#F6FAF7;border-top:1px solid #EAF4EE;padding:14px 28px;text-align:center;font-size:12px;color:#52645B;">
                        Email gửi tự động từ SPORTHUB. Chúc bạn có trận đấu thật vui!
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """;

        return template
                .replace("{{customerName}}", escape(booking.getCustomerName()))
                .replace("{{bookingCode}}", escape(booking.getBookingCode()))
                .replace("{{paymentBadgeStyle}}", paymentBadge.style())
                .replace("{{paymentLabel}}", escape(paymentBadge.label()))
                .replace("{{detailsRows}}", rows.toString())
                .replace("{{totalAmount}}", formatVnd(totalAmount))
                .replace("{{paidAmount}}", formatVnd(paidAmount))
                .replace("{{remainingAmount}}", formatVnd(remainingAmount))
                .replace("{{mapsButton}}", mapsButton);
    }

    // ===== 3. HÀM PHỤ=====
    private String detailRow(String label, String value, boolean bold, boolean hasBorder) {
        String border = hasBorder ? "border-bottom:1px solid #EAF4EE;" : "";
        String valueWeight = bold ? "font-weight:700;color:#18382D;" : "color:#252C29;";
        return "<tr>"
                + "<td style=\"padding:9px 12px 9px 0;" + border + "color:#52645B;font-size:14px;vertical-align:top;white-space:nowrap;\">"
                + escape(label) + "</td>"
                + "<td style=\"padding:9px 0;" + border + valueWeight + "font-size:14px;vertical-align:top;text-align:right;\">"
                + escape(value) + "</td>"
                + "</tr>";
    }

    private record PaymentBadge(String label, String style) {}

    private PaymentBadge resolvePaymentBadge(String paymentStatus) {
        if ("PAID".equals(paymentStatus)) {
            return new PaymentBadge("Đã thanh toán toàn bộ", "background:#EAF4EE;border:1px solid #8FB9A8;color:#295A50;");
        }
        if ("PARTIALLY_PAID".equals(paymentStatus)) {
            return new PaymentBadge("Đã thanh toán cọc", "background:#FFFBEB;border:1px solid #D8B866;color:#92400E;");
        }
        return new PaymentBadge("Thanh toán tại sân", "background:#F1F5F9;border:1px solid #E2E8F0;color:#475569;");
    }

    private String formatVietnameseDate(LocalDate date) {
        if (date == null) return "";
        String weekday = switch (date.getDayOfWeek()) {
            case MONDAY -> "Thứ 2";
            case TUESDAY -> "Thứ 3";
            case WEDNESDAY -> "Thứ 4";
            case THURSDAY -> "Thứ 5";
            case FRIDAY -> "Thứ 6";
            case SATURDAY -> "Thứ 7";
            case SUNDAY -> "Chủ nhật";
        };
        return weekday + ", " + date.format(VN_DATE_FORMAT);
    }

    private String formatVnd(int amount) {
        return NumberFormat.getInstance(VN_LOCALE).format(amount) + "đ";
    }

    private String escape(String value) {
        return value == null ? "" : HtmlUtils.htmlEscape(value);
    }
}