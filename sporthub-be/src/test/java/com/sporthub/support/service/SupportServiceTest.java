package com.sporthub.support.service;

import com.sporthub.admin.service.AdminService;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho SupportService (gửi yêu cầu hỗ trợ, xin mở thêm sân, Admin lọc/phản hồi và duyệt tạo sân mới)
@ExtendWith(MockitoExtension.class)
class SupportServiceTest {

    @Mock
    private AdminService adminService;
    @Mock
    private SupportTicketRepository supportTicketRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private FieldRepository fieldRepository;
    @Mock
    private NotificationService notificationService;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private SupportService supportService;

    // Chạy trước mỗi ca test: lắp các kho giả và dịch vụ thông báo/sự kiện giả vào SupportService thật
    @BeforeEach
    void setUp() {
        supportService = new SupportService(
                adminService, supportTicketRepository, userRepository,
                fieldRepository, notificationService, eventPublisher
        );
    }

    // Hàm phụ: tạo nhanh 1 tài khoản User giả theo vai trò và trạng thái
    private User buildUser(Long id, String role, String status) {
        User u = new User();
        u.setId(id);
        u.setUsername("user_" + id);
        u.setRole(role);
        u.setStatus(status);
        return u;
    }

    // Gửi yêu cầu hỗ trợ chung (GENERAL): khách vãng lai tạo được ticket OPEN + báo Admin; chặn Admin tự gửi hỗ trợ
    @Test
    void createTicket_guestGeneral_savesOpenTicketAndBlocksAdminSender() {
        CreateSupportTicketRequest guestReq = new CreateSupportTicketRequest(
                "GENERAL", " Khách Hàng ", " 0901234567 ", " Guest@Mail.VN ",
                "   ", " Cần hỗ trợ tìm sân ", null
        );
        when(supportTicketRepository.save(any(SupportTicket.class))).thenAnswer(inv -> {
            SupportTicket t = inv.getArgument(0);
            t.setId(1L);
            return t;
        });

        SupportTicketResponse res = supportService.createTicket(guestReq, null);

        assertEquals("GUEST", res.senderRole());
        assertEquals("OPEN", res.status());
        assertEquals("guest@mail.vn", res.senderEmail());
        assertEquals("Yêu cầu hỗ trợ Người chơi", res.subject());
        verify(notificationService).notifyAllAdmins(
                eq("ADMIN_SUPPORT_NEW"), anyString(), anyString(), eq("/admin/support?status=OPEN")
        );

        when(userRepository.findById(99L)).thenReturn(Optional.of(buildUser(99L, "ADMIN", "ACTIVE")));
        assertThrows(IllegalArgumentException.class, () -> supportService.createTicket(guestReq, 99L));
    }

    // Gửi yêu cầu mở thêm cơ sở (ADD_FIELD): bắt buộc đăng nhập Chủ sân ACTIVE và điền đủ thông tin sân mới
    @Test
    void createTicket_addField_requiresActiveOwnerAndNewFieldInfo() {
        NewFieldInfo info = new NewFieldInfo(" Sân Mới ", " 0909111222 ", " 10 Lê Lợi ", " Bến Nghé ", " Quận 1 ");
        CreateSupportTicketRequest req = new CreateSupportTicketRequest(
                "ADD_FIELD", "Chủ Sân", "0909111222", "owner@mail.vn", null, "Xin mở chi nhánh 2", info
        );

        assertThrows(AccessDeniedException.class, () -> supportService.createTicket(req, null));

        User owner = buildUser(10L, "FIELD_OWNER", "ACTIVE");
        when(userRepository.findById(10L)).thenReturn(Optional.of(owner));

        CreateSupportTicketRequest missingInfo = new CreateSupportTicketRequest(
                "ADD_FIELD", "Chủ Sân", "0909111222", null, null, "Xin mở thêm sân", null
        );
        assertThrows(IllegalArgumentException.class, () -> supportService.createTicket(missingInfo, 10L));

        when(supportTicketRepository.save(any(SupportTicket.class))).thenAnswer(inv -> {
            SupportTicket t = inv.getArgument(0);
            t.setId(2L);
            return t;
        });

        SupportTicketResponse res = supportService.createTicket(req, 10L);
        assertEquals("Yêu cầu mở thêm sân: Sân Mới", res.subject());
        assertEquals("Sân Mới", res.newField().name());
    }

    // Admin xem danh sách yêu cầu hỗ trợ: ưu tiên ticket OPEN lên đầu và lọc đúng theo trạng thái, phân loại, từ khóa không dấu
    @Test
    void getAdminTickets_prioritizesOpenAndFiltersByStatusCategoryAndKeyword() {
        SupportTicket resolved = new SupportTicket();
        resolved.setId(1L);
        resolved.setCategory("GENERAL");
        resolved.setSenderName("Trần Bình");
        resolved.setSenderPhone("0901111111");
        resolved.setSubject("Hỏi lịch");
        resolved.setContent("Nội dung 1");
        resolved.setStatus("RESOLVED");

        SupportTicket open = new SupportTicket();
        open.setId(2L);
        open.setUserId(10L);
        open.setCategory("GENERAL");
        open.setSenderName("Nguyễn Thủ Đức");
        open.setSenderPhone("0902222222");
        open.setSubject("Cần hỗ trợ");
        open.setContent("Nội dung 2");
        open.setStatus("OPEN");

        when(supportTicketRepository.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(resolved, open));
        when(userRepository.findAllById(any())).thenReturn(List.of(buildUser(10L, "PLAYER", "ACTIVE")));

        List<SupportTicketResponse> all = supportService.getAdminTickets(1L, null, null, null);
        assertEquals(List.of(2L, 1L), all.stream().map(SupportTicketResponse::id).toList());

        List<SupportTicketResponse> filtered = supportService.getAdminTickets(1L, "OPEN", "GENERAL", "thu duc");
        assertEquals(1, filtered.size());
        assertEquals(2L, filtered.getFirst().id());
    }

    // Admin phản hồi yêu cầu hỗ trợ: đổi trạng thái sang RESOLVED, gửi thông báo cho người gửi và phát sự kiện gửi email
    @Test
    void replyTicket_resolvesNotifiesSenderAndPublishesEmailEvent() {
        SupportTicket ticket = new SupportTicket();
        ticket.setId(5L);
        ticket.setUserId(10L);
        ticket.setCategory("ADD_FIELD");
        ticket.setSenderEmail("owner@sporthub.vn");
        ticket.setNewField(new NewFieldInfo("Sân 2", "0901234567", "12 ABC", "Phường 1", null));
        ticket.setStatus("OPEN");

        when(supportTicketRepository.findById(5L)).thenReturn(Optional.of(ticket));
        when(supportTicketRepository.save(ticket)).thenReturn(ticket);
        when(userRepository.findById(10L)).thenReturn(Optional.of(buildUser(10L, "FIELD_OWNER", "ACTIVE")));

        SupportTicketResponse res = supportService.replyTicket(
                1L, 5L, new ReplySupportTicketRequest("Hồ sơ chưa đủ giấy tờ.")
        );

        assertEquals("RESOLVED", res.status());
        verify(notificationService).notifyUser(
                eq(10L), eq("SUPPORT_FIELD_REJECTED"), anyString(), eq("Hồ sơ chưa đủ giấy tờ."), eq("/owner/field")
        );
        verify(eventPublisher).publishEvent(any(SupportRepliedEvent.class));
    }

    // Admin duyệt yêu cầu mở thêm sân: tạo mới 1 cơ sở PENDING_APPROVAL cho Chủ sân, đóng ticket RESOLVED, gửi chuông + email
    @Test
    void approveNewField_createsPendingFieldResolvesTicketAndNotifiesOwner() {
        SupportTicket ticket = new SupportTicket();
        ticket.setId(6L);
        ticket.setUserId(10L);
        ticket.setCategory("ADD_FIELD");
        ticket.setSenderEmail("owner@sporthub.vn");
        ticket.setNewField(new NewFieldInfo("Sân Thủ Đức 2", "0909888777", "99 Kha Vạn Cân", "Linh Tây", "Thủ Đức"));
        ticket.setStatus("OPEN");

        when(supportTicketRepository.findById(6L)).thenReturn(Optional.of(ticket));
        when(userRepository.findById(10L)).thenReturn(Optional.of(buildUser(10L, "FIELD_OWNER", "ACTIVE")));
        when(fieldRepository.save(any(Field.class))).thenAnswer(inv -> {
            Field f = inv.getArgument(0);
            f.setId(88L);
            return f;
        });
        when(supportTicketRepository.save(ticket)).thenReturn(ticket);

        SupportTicketResponse res = supportService.approveNewField(1L, 6L);

        assertEquals("RESOLVED", res.status());
        verify(fieldRepository).save(any(Field.class));
        verify(notificationService).notifyUser(
                eq(10L), eq("OWNER_FIELD_GRANTED"), anyString(), anyString(), eq("/owner/field")
        );
        verify(eventPublisher).publishEvent(any(SupportRepliedEvent.class));
    }

    // Chặn duyệt mở thêm sân sai điều kiện: ticket không phải ADD_FIELD, ticket đã xử lý xong (RESOLVED) hoặc Chủ sân bị khóa
    @Test
    void approveNewField_rejectsInvalidCategoryAlreadyResolvedOrLockedOwner() {
        SupportTicket general = new SupportTicket();
        general.setCategory("GENERAL");
        when(supportTicketRepository.findById(1L)).thenReturn(Optional.of(general));
        assertThrows(IllegalArgumentException.class, () -> supportService.approveNewField(1L, 1L));

        SupportTicket resolved = new SupportTicket();
        resolved.setCategory("ADD_FIELD");
        resolved.setNewField(new NewFieldInfo("A", "0901111111", "1", "P1", null));
        resolved.setStatus("RESOLVED");
        when(supportTicketRepository.findById(2L)).thenReturn(Optional.of(resolved));
        assertThrows(IllegalStateException.class, () -> supportService.approveNewField(1L, 2L));

        SupportTicket lockedOwnerTicket = new SupportTicket();
        lockedOwnerTicket.setCategory("ADD_FIELD");
        lockedOwnerTicket.setUserId(20L);
        lockedOwnerTicket.setNewField(new NewFieldInfo("A", "0901111111", "1", "P1", null));
        lockedOwnerTicket.setStatus("OPEN");
        when(supportTicketRepository.findById(3L)).thenReturn(Optional.of(lockedOwnerTicket));
        when(userRepository.findById(20L)).thenReturn(Optional.of(buildUser(20L, "FIELD_OWNER", "LOCKED")));
        assertThrows(IllegalStateException.class, () -> supportService.approveNewField(1L, 3L));
    }
}