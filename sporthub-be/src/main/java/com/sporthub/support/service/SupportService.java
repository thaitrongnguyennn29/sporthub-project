package com.sporthub.support.service;

import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.common.util.TextNormalizer;
import com.sporthub.field.entity.Field;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.support.dto.CreateSupportTicketRequest;
import com.sporthub.support.dto.NewFieldInfo;
import com.sporthub.support.dto.ReplySupportTicketRequest;
import com.sporthub.support.dto.SupportTicketResponse;
import com.sporthub.support.entity.SupportTicket;
import com.sporthub.support.event.SupportRepliedEvent;
import com.sporthub.support.repository.SupportTicketRepository;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

@Service
public class SupportService {

    private final SupportTicketRepository supportTicketRepository;
    private final UserRepository userRepository;
    private final FieldRepository fieldRepository;
    private final NotificationService notificationService;
    private final ApplicationEventPublisher eventPublisher;

    public SupportService(
            SupportTicketRepository supportTicketRepository,
            UserRepository userRepository,
            FieldRepository fieldRepository,
            NotificationService notificationService,
            ApplicationEventPublisher eventPublisher
    ) {
        this.supportTicketRepository = supportTicketRepository;
        this.userRepository = userRepository;
        this.fieldRepository = fieldRepository;
        this.notificationService = notificationService;
        this.eventPublisher = eventPublisher;
    }

    // ===== 1. TIẾP NHẬN YÊU CẦU HỖ TRỢ (KHÁCH VÃNG LAI / NGƯỜI CHƠI / CHỦ SÂN) =====
    @Transactional
    public SupportTicketResponse createTicket(CreateSupportTicketRequest request, Long userId) {
        User sender = null;
        if (userId != null) {
            sender = userRepository.findById(userId)
                    .orElseThrow(() -> new SecurityException("Tài khoản không còn tồn tại."));
            if (!"ACTIVE".equals(sender.getStatus())) {
                throw new SecurityException("Tài khoản hiện không hợp lệ hoặc đã bị khóa.");
            }
            if ("ADMIN".equals(sender.getRole())) {
                throw new IllegalArgumentException("Tài khoản Quản trị viên không gửi yêu cầu hỗ trợ tại đây.");
            }
        }

        String category = request.category().trim().toUpperCase(Locale.ROOT);
        NewFieldInfo cleanNewField = null;

        if ("ADD_FIELD".equals(category)) {
            if (sender == null || !"FIELD_OWNER".equals(sender.getRole())) {
                throw new AccessDeniedException("Chỉ tài khoản Chủ sân đang hoạt động mới được yêu cầu mở thêm sân.");
            }
            if (request.newField() == null) {
                throw new IllegalArgumentException("Vui lòng nhập đầy đủ thông tin sân mới cần mở.");
            }
            cleanNewField = new NewFieldInfo(
                    request.newField().name().trim(),
                    request.newField().phone().trim(),
                    request.newField().streetAddress().trim(),
                    request.newField().ward().trim(),
                    ScheduleTimeUtils.trimToNull(request.newField().legacyArea())
            );
        }

        String cleanEmail = ScheduleTimeUtils.trimToNull(request.senderEmail());
        if (cleanEmail != null) {
            cleanEmail = cleanEmail.toLowerCase(Locale.ROOT);
        }

        String subject = ScheduleTimeUtils.trimToNull(request.subject());
        if (subject == null) {
            subject = (cleanNewField != null)
                    ? "Yêu cầu mở thêm sân: " + cleanNewField.name()
                    : resolveDefaultSubject(category, sender);
        }

        SupportTicket ticket = new SupportTicket();
        ticket.setUserId(sender != null ? sender.getId() : null);
        ticket.setCategory(category);
        ticket.setSenderName(request.senderName().trim());
        ticket.setSenderPhone(request.senderPhone().trim());
        ticket.setSenderEmail(cleanEmail);
        ticket.setSubject(subject);
        ticket.setContent(request.content().trim());
        ticket.setNewField(cleanNewField);
        ticket.setStatus("OPEN");
        ticket.setCreatedAt(ScheduleTimeUtils.nowVn().toOffsetDateTime());

        SupportTicket saved = supportTicketRepository.save(ticket);

        String adminMessage = (cleanNewField != null)
                ? saved.getSenderName() + " (SĐT " + saved.getSenderPhone()
                  + ") đề nghị mở sân \"" + cleanNewField.name() + "\" tại " + cleanNewField.ward() + "."
                : saved.getSenderName() + " (SĐT " + saved.getSenderPhone() + ") vừa gửi một yêu cầu mới.";

        notificationService.notifyAllAdmins(
                "ADMIN_SUPPORT_NEW",
                resolveAdminNotificationTitle(category, sender),
                adminMessage,
                "/admin/support?status=OPEN"
        );

        return toResponse(saved, sender);
    }

    // ===== 2. QUẢN TRỊ VIÊN LẤY DANH SÁCH YÊU CẦU (ƯU TIÊN CHỜ XỬ LÝ LÊN ĐẦU) =====
    @Transactional(readOnly = true)
    public List<SupportTicketResponse> getAdminTickets(Long adminId, String statusFilter, String categoryFilter, String q) {
        verifyActiveAdmin(adminId);

        List<SupportTicket> tickets = supportTicketRepository.findAllByOrderByCreatedAtDesc();
        if (tickets.isEmpty()) {
            return List.of();
        }

        // Đọc gom lô thông tin tài khoản người gửi để tránh N+1 query
        Set<Long> userIds = new HashSet<>();
        for (SupportTicket ticket : tickets) {
            if (ticket.getUserId() != null) {
                userIds.add(ticket.getUserId());
            }
        }
        Map<Long, User> userMap = new HashMap<>();
        for (User u : userRepository.findAllById(userIds)) {
            userMap.put(u.getId(), u);
        }

        String cleanStatus = statusFilter == null ? "" : statusFilter.trim().toUpperCase(Locale.ROOT);
        String cleanCategory = categoryFilter == null ? "" : categoryFilter.trim().toUpperCase(Locale.ROOT);
        String keyword = TextNormalizer.normalize(q);

        List<SupportTicketResponse> openList = new ArrayList<>();
        List<SupportTicketResponse> resolvedList = new ArrayList<>();

        for (SupportTicket ticket : tickets) {
            if (!cleanStatus.isEmpty() && !cleanStatus.equals(ticket.getStatus())) {
                continue;
            }
            if (!cleanCategory.isEmpty() && !cleanCategory.equals(ticket.getCategory())) {
                continue;
            }

            User sender = ticket.getUserId() != null ? userMap.get(ticket.getUserId()) : null;
            if (!keyword.isEmpty() && !matchesKeyword(ticket, sender, keyword)) {
                continue;
            }

            SupportTicketResponse dto = toResponse(ticket, sender);
            if ("OPEN".equals(ticket.getStatus())) {
                openList.add(dto);
            } else {
                resolvedList.add(dto);
            }
        }

        openList.addAll(resolvedList);
        return openList;
    }

    // ===== 3. QUẢN TRỊ VIÊN GỬI PHẢN HỒI HOẶC ĐÁNH DẤU ĐÃ XỬ LÝ =====
    @Transactional
    public SupportTicketResponse replyTicket(Long adminId, Long ticketId, ReplySupportTicketRequest request) {
        verifyActiveAdmin(adminId);

        SupportTicket ticket = supportTicketRepository.findById(ticketId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy yêu cầu hỗ trợ."));

        String replyText = ScheduleTimeUtils.trimToNull(request != null ? request.adminReply() : null);
        ticket.setAdminReply(replyText);
        ticket.setStatus("RESOLVED");
        ticket.setResolvedAt(ScheduleTimeUtils.nowVn().toOffsetDateTime());
        SupportTicket saved = supportTicketRepository.save(ticket);

        User sender = saved.getUserId() != null
                ? userRepository.findById(saved.getUserId()).orElse(null)
                : null;

        if (replyText != null) {
            if (sender != null) {
                boolean isAddField = "ADD_FIELD".equals(saved.getCategory());
                String notifType = (isAddField && saved.getNewField() != null)
                        ? "SUPPORT_FIELD_REJECTED"
                        : "SUPPORT_REPLIED";
                String notifTitle = isAddField
                        ? (saved.getNewField() != null
                           ? "Từ chối mở thêm sân \"" + saved.getNewField().name() + "\""
                           : "Phản hồi yêu cầu mở thêm sân")
                        : "Phản hồi yêu cầu hỗ trợ";
                String targetUrl = ("FIELD_OWNER".equals(sender.getRole()) && isAddField)
                        ? "/owner/field"
                        : null;

                notificationService.notifyUser(
                        sender.getId(),
                        notifType,
                        notifTitle,
                        replyText,
                        targetUrl
                );
            }

            if (saved.getSenderEmail() != null && !saved.getSenderEmail().isBlank()) {
                eventPublisher.publishEvent(new SupportRepliedEvent(saved.getId()));
            }
        }

        return toResponse(saved, sender);
    }

    // ===== 4. QUẢN TRỊ VIÊN DUYỆT CẤP SÂN MỚI TỪ PHIẾU YÊU CẦU MỞ THÊM SÂN =====
    @Transactional
    public SupportTicketResponse approveNewField(Long adminId, Long ticketId) {
        verifyActiveAdmin(adminId);

        SupportTicket ticket = supportTicketRepository.findById(ticketId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy yêu cầu hỗ trợ."));

        if (!"ADD_FIELD".equals(ticket.getCategory()) || ticket.getNewField() == null) {
            throw new IllegalArgumentException("Phiếu hỗ trợ này không phải yêu cầu mở thêm sân hợp lệ.");
        }
        if (!"OPEN".equals(ticket.getStatus())) {
            throw new IllegalStateException("Yêu cầu mở thêm sân này đã được xử lý trước đó.");
        }
        if (ticket.getUserId() == null) {
            throw new IllegalStateException("Không xác định được tài khoản Chủ sân gửi yêu cầu.");
        }

        User owner = userRepository.findById(ticket.getUserId())
                .orElseThrow(() -> new IllegalStateException("Tài khoản Chủ sân gửi yêu cầu không còn tồn tại."));
        if (!"FIELD_OWNER".equals(owner.getRole()) || !"ACTIVE".equals(owner.getStatus())) {
            throw new IllegalStateException("Tài khoản Chủ sân hiện không ở trạng thái hoạt động để cấp sân.");
        }

        NewFieldInfo info = ticket.getNewField();
        Field field = new Field();
        field.setOwnerId(owner.getId());
        field.setName(info.name().trim());
        field.setPhone(info.phone().trim());
        field.setStreetAddress(info.streetAddress().trim());
        field.setWard(info.ward().trim());
        field.setCity("TP.HCM");
        field.setLegacyArea(ScheduleTimeUtils.trimToNull(info.legacyArea()));
        field.setRating(new BigDecimal("5.0"));
        field.setReviewsCount(0);
        field.setStatus("PENDING_APPROVAL");
        Field savedField = fieldRepository.save(field);

        String approvalNote = "Đã duyệt cấp sân \"" + savedField.getName()
                + "\". Vui lòng thiết lập sân con và bảng giá tại mục Quản lý sân để chờ duyệt hiển thị công khai.";
        ticket.setAdminReply(approvalNote);
        ticket.setStatus("RESOLVED");
        ticket.setResolvedAt(ScheduleTimeUtils.nowVn().toOffsetDateTime());
        SupportTicket savedTicket = supportTicketRepository.save(ticket);

        notificationService.notifyUser(
                owner.getId(),
                "OWNER_FIELD_GRANTED",
                "Đã duyệt mở thêm sân \"" + savedField.getName() + "\"",
                approvalNote,
                "/owner/field"
        );

        if (savedTicket.getSenderEmail() != null && !savedTicket.getSenderEmail().isBlank()) {
            eventPublisher.publishEvent(new SupportRepliedEvent(savedTicket.getId()));
        }

        return toResponse(savedTicket, owner);
    }

    // ===== 5. CÁC HÀM PHỤ =====
    private void verifyActiveAdmin(Long adminId) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new SecurityException("Tài khoản quản trị không còn tồn tại."));
        if (!"ADMIN".equals(admin.getRole()) || !"ACTIVE".equals(admin.getStatus())) {
            throw new SecurityException("Tài khoản quản trị không còn hiệu lực.");
        }
    }

    private String resolveDefaultSubject(String category, User sender) {
        if ("ADD_FIELD".equals(category)) return "Yêu cầu mở thêm sân mới";
        if ("OWNER_PARTNER".equals(category)) {
            return (sender != null && "FIELD_OWNER".equals(sender.getRole()))
                    ? "Yêu cầu hỗ trợ vận hành sân"
                    : "Liên hệ hỗ trợ & hợp tác Chủ sân";
        }
        return "Yêu cầu hỗ trợ Người chơi";
    }

    private String resolveAdminNotificationTitle(String category, User sender) {
        if ("ADD_FIELD".equals(category)) return "Chủ sân yêu cầu mở thêm sân";
        if ("OWNER_PARTNER".equals(category)) {
            return (sender != null && "FIELD_OWNER".equals(sender.getRole()))
                    ? "Chủ sân gửi yêu cầu hỗ trợ"
                    : "Liên hệ hỗ trợ / hợp tác Chủ sân";
        }
        return "Yêu cầu hỗ trợ mới";
    }

    private boolean matchesKeyword(SupportTicket ticket, User sender, String normalizedKeyword) {
        String username = sender != null ? sender.getUsername() : "";
        NewFieldInfo nf = ticket.getNewField();
        String newFieldText = nf != null
                ? (nf.name() + " " + nf.streetAddress() + " " + nf.ward() + " "
                   + (nf.legacyArea() != null ? nf.legacyArea() : "") + " " + nf.phone())
                : "";
        String combined = TextNormalizer.normalize(
                ticket.getSenderName() + " "
                        + ticket.getSenderPhone() + " "
                        + (ticket.getSenderEmail() != null ? ticket.getSenderEmail() : "") + " "
                        + ticket.getSubject() + " "
                        + ticket.getContent() + " "
                        + username + " "
                        + newFieldText
        );
        return combined.contains(normalizedKeyword);
    }

    private SupportTicketResponse toResponse(SupportTicket ticket, User sender) {
        String senderRole = sender != null ? sender.getRole() : "GUEST";
        String senderUsername = sender != null ? sender.getUsername() : null;
        return new SupportTicketResponse(
                ticket.getId(),
                ticket.getUserId(),
                senderUsername,
                senderRole,
                ticket.getCategory(),
                ticket.getSenderName(),
                ticket.getSenderPhone(),
                ticket.getSenderEmail(),
                ticket.getSubject(),
                ticket.getContent(),
                ticket.getNewField(),
                ticket.getStatus(),
                ticket.getAdminReply(),
                ticket.getCreatedAt(),
                ticket.getResolvedAt()
        );
    }
}