package com.sporthub.support.service;

import com.sporthub.mail.service.MailService;
import com.sporthub.support.entity.SupportTicket;
import com.sporthub.support.event.SupportRepliedEvent;
import com.sporthub.support.repository.SupportTicketRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.util.HtmlUtils;

@Component
public class SupportReplyMailListener {

    private static final Logger log = LoggerFactory.getLogger(SupportReplyMailListener.class);

    private final SupportTicketRepository supportTicketRepository;
    private final MailService mailService;

    public SupportReplyMailListener(
            SupportTicketRepository supportTicketRepository,
            MailService mailService
    ) {
        this.supportTicketRepository = supportTicketRepository;
        this.mailService = mailService;
    }

    // ===== 1. GỬI EMAIL PHẢN HỒI HỖ TRỢ SAU KHI POSTGRESQL COMMIT =====
    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleSupportReplied(SupportRepliedEvent event) {
        try {
            SupportTicket ticket = supportTicketRepository.findById(event.ticketId()).orElse(null);
            if (ticket == null) return;

            String recipientEmail = ticket.getSenderEmail();
            if (recipientEmail == null || recipientEmail.isBlank()) return;

            String subject = "[SPORTHUB] Phản hồi yêu cầu hỗ trợ: " + ticket.getSubject();
            mailService.sendHtmlEmail(recipientEmail, subject, buildReplyHtml(ticket));
        } catch (Exception e) {
            log.error("Lỗi gửi email phản hồi cho ticketId={}: {}", event.ticketId(), e.getMessage(), e);
        }
    }

    // ===== 2. DỰNG MẪU HTML ĐỒNG BỘ TÔNG MÀU VỚI PHIẾU XÁC NHẬN ĐẶT SÂN =====
    private String buildReplyHtml(SupportTicket ticket) {
        String template = """
                <!DOCTYPE html>
                <html lang="vi">
                <body style="margin:0;padding:24px 12px;background:#F6FAF7;font-family:Arial,Helvetica,sans-serif;color:#252C29;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#FFFFFF;border:1px solid #CFE5DA;border-radius:16px;overflow:hidden;">
                    <tr>
                      <td style="background:#0E241F;padding:22px 28px;text-align:center;border-bottom:3px solid #D8B866;">
                        <div style="font-size:24px;font-weight:800;letter-spacing:2px;color:#D8B866;">SPORTHUB</div>
                        <div style="margin-top:6px;font-size:17px;font-weight:700;color:#FFFFFF;">Phản hồi yêu cầu hỗ trợ</div>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:24px 28px;">
                        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;">
                          Xin chào <strong>{{senderName}}</strong>, Quản trị viên SPORTHUB đã phản hồi yêu cầu <strong>"{{subject}}"</strong> của bạn:
                        </p>
                        <div style="background:#EAF4EE;border:1px solid #8FB9A8;border-radius:12px;padding:16px 18px;margin-bottom:18px;">
                          <div style="font-size:11px;font-weight:700;color:#295A50;text-transform:uppercase;letter-spacing:1px;">Nội dung phản hồi</div>
                          <div style="margin-top:8px;font-size:14px;line-height:1.65;color:#18382D;">{{adminReply}}</div>
                        </div>
                        <div style="background:#F6FAF7;border:1px solid #CFE5DA;border-radius:12px;padding:14px 18px;">
                          <div style="font-size:11px;font-weight:700;color:#52645B;text-transform:uppercase;letter-spacing:1px;">Nội dung bạn đã gửi</div>
                          <div style="margin-top:6px;font-size:13px;line-height:1.6;color:#52645B;">{{originalContent}}</div>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td style="background:#F6FAF7;border-top:1px solid #EAF4EE;padding:14px 28px;text-align:center;font-size:12px;color:#52645B;">
                        Email gửi tự động từ bộ phận Hỗ trợ SPORTHUB.
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """;

        return template
                .replace("{{senderName}}", escape(ticket.getSenderName()))
                .replace("{{subject}}", escape(ticket.getSubject()))
                .replace("{{adminReply}}", escapeMultiline(ticket.getAdminReply()))
                .replace("{{originalContent}}", escapeMultiline(ticket.getContent()));
    }

    private String escape(String value) {
        return value == null ? "" : HtmlUtils.htmlEscape(value);
    }

    private String escapeMultiline(String value) {
        return escape(value).replace("\r\n", "\n").replace("\n", "<br/>");
    }
}