package com.sporthub.admin.service;

import com.sporthub.admin.dto.response.AdminFieldResponse;
import com.sporthub.admin.dto.response.AdminTransactionResponse;
import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.TextNormalizer;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldCacheService;
import com.sporthub.field.service.FieldService;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.payment.entity.PaymentTransaction;
import com.sporthub.payment.repository.PaymentTransactionRepository;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

@Service
public class AdminResourceService {

    private final AdminService adminService;
    private final FieldRepository fieldRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final SubFieldRepository subFieldRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final FieldCacheService fieldCacheService;
    private final NotificationService notificationService;

    public AdminResourceService(
            AdminService adminService,
            FieldRepository fieldRepository,
            PricingRuleRepository pricingRuleRepository,
            SubFieldRepository subFieldRepository,
            UserRepository userRepository,
            BookingRepository bookingRepository,
            PaymentTransactionRepository paymentTransactionRepository,
            FieldCacheService fieldCacheService,
            NotificationService notificationService
    ) {
        this.adminService = adminService;
        this.fieldRepository = fieldRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.subFieldRepository = subFieldRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.paymentTransactionRepository = paymentTransactionRepository;
        this.fieldCacheService = fieldCacheService;
        this.notificationService = notificationService;
    }

    // ===== 1. LẤY DANH SÁCH TOÀN BỘ CỤM SÂN KÈM CHỦ SÂN & THỐNG KÊ (ƯU TIÊN CHỜ DUYỆT LÊN ĐẦU) =====
    @Transactional(readOnly = true)
    public List<AdminFieldResponse> getFields(Long adminId, String statusFilter, String q) {
        adminService.verifyActiveAdmin(adminId);

        List<Field> fields = fieldRepository.findAllByOrderByIdAsc();
        if (fields.isEmpty()) {
            return List.of();
        }

        // 1.1. Đọc gom lô chủ sân, sân con và số đơn CONFIRMED (tránh N+1)
        Set<Long> ownerIds = new HashSet<>();
        for (Field field : fields) {
            ownerIds.add(field.getOwnerId());
        }
        Map<Long, User> ownerMap = new HashMap<>();
        for (User owner : userRepository.findAllById(ownerIds)) {
            ownerMap.put(owner.getId(), owner);
        }

        Map<Long, Integer> totalSubMap = new HashMap<>();
        Map<Long, Integer> activeSubMap = new HashMap<>();
        for (SubField sf : subFieldRepository.findAll()) {
            if ("DELETED".equals(sf.getStatus())) {
                continue;
            }
            totalSubMap.merge(sf.getFieldId(), 1, Integer::sum);
            if ("ACTIVE".equals(sf.getStatus())) {
                activeSubMap.merge(sf.getFieldId(), 1, Integer::sum);
            }
        }

        Map<Long, Long> bookingCountMap = new HashMap<>();
        for (BookingRepository.FieldBookingCountRow row : bookingRepository.countConfirmedBookingsByField()) {
            bookingCountMap.put(row.getFieldId(), row.getBookingCount());
        }

        // 1.2. Lọc theo trạng thái (PENDING_APPROVAL / ACTIVE / HIDDEN) & từ khóa, đẩy sân chờ duyệt lên đầu
        String cleanStatus = statusFilter == null ? "" : statusFilter.trim().toUpperCase();
        String keyword = TextNormalizer.normalize(q);
        List<AdminFieldResponse> pendingList = new ArrayList<>();
        List<AdminFieldResponse> otherList = new ArrayList<>();

        for (Field field : fields) {
            if (!cleanStatus.isEmpty() && !cleanStatus.equals(field.getStatus())) {
                continue;
            }

            User owner = ownerMap.get(field.getOwnerId());
            if (!keyword.isEmpty() && !matchesFieldKeyword(field, owner, keyword)) {
                continue;
            }

            AdminFieldResponse dto = toFieldResponse(
                    field,
                    owner,
                    activeSubMap.getOrDefault(field.getId(), 0),
                    totalSubMap.getOrDefault(field.getId(), 0),
                    bookingCountMap.getOrDefault(field.getId(), 0L)
            );
            if ("PENDING_APPROVAL".equals(field.getStatus())) {
                pendingList.add(dto);
            } else {
                otherList.add(dto);
            }
        }

        pendingList.addAll(otherList);
        return pendingList;
    }

    // ===== 2. DUYỆT / ẨN / MỞ LẠI CỤM SÂN + XÓA CACHE REDIS NGAY LẬP TỨC =====
    @Transactional
    public AdminFieldResponse updateFieldStatus(Long adminId, Long fieldId, String nextStatus) {
        adminService.verifyActiveAdmin(adminId);

        Field field = fieldRepository.findById(fieldId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy cụm sân."));

        String cleanStatus = nextStatus == null ? "" : nextStatus.trim().toUpperCase();
        if (!"ACTIVE".equals(cleanStatus) && !"HIDDEN".equals(cleanStatus)) {
            throw new IllegalArgumentException("Trạng thái cụm sân chỉ hỗ trợ ACTIVE hoặc HIDDEN.");
        }

        // Chặn Admin duyệt/mở hiển thị cơ sở chưa có sân con đang mở hoặc chưa có bảng giá
        if ("ACTIVE".equals(cleanStatus)) {
            if (!subFieldRepository.existsByFieldIdAndStatus(fieldId, "ACTIVE")) {
                throw new IllegalStateException(
                        "Không thể duyệt mở hiển thị: cơ sở chưa có sân con nào đang mở."
                );
            }
            if (!pricingRuleRepository.existsByFieldIdAndIsActiveTrue(fieldId)) {
                throw new IllegalStateException(
                        "Không thể duyệt mở hiển thị: cơ sở chưa có khung giá nào đang bật."
                );
            }
        }

        String previousStatus = field.getStatus();
        field.setStatus(cleanStatus);
        Field saved = fieldRepository.save(field);

        // Xóa cache sân nổi bật & danh sách phường trên Redis để trang công khai cập nhật ngay
        fieldCacheService.evictAll();
        notifyFieldStatusChanged(saved, previousStatus, cleanStatus);

        User owner = userRepository.findById(saved.getOwnerId()).orElse(null);
        List<SubField> fieldSubFields = subFieldRepository
                .findByFieldIdAndStatusNotOrderByNameAsc(saved.getId(), "DELETED");
        int totalSub = fieldSubFields.size();
        int activeSub = (int) fieldSubFields.stream().filter(sf -> "ACTIVE".equals(sf.getStatus())).count();

        long confirmedCount = 0;
        for (BookingRepository.FieldBookingCountRow row : bookingRepository.countConfirmedBookingsByField()) {
            if (saved.getId().equals(row.getFieldId())) {
                confirmedCount = row.getBookingCount();
                break;
            }
        }

        return toFieldResponse(saved, owner, activeSub, totalSub, confirmedCount);
    }

    // ===== 3. ĐỐI SOÁT DANH SÁCH GIAO DỊCH CHUYỂN KHOẢN VIETQR =====
    @Transactional(readOnly = true)
    public List<AdminTransactionResponse> getTransactions(Long adminId, String status, String q) {
        adminService.verifyActiveAdmin(adminId);

        List<PaymentTransaction> transactions = paymentTransactionRepository.findAllByOrderByReceivedAtDesc();
        if (transactions.isEmpty()) {
            return List.of();
        }

        // 3.1. Đọc gom lô bookings -> sub_fields -> fields (tránh N+1)
        Set<Long> bookingIds = new HashSet<>();
        for (PaymentTransaction tx : transactions) {
            if (tx.getBookingId() != null) {
                bookingIds.add(tx.getBookingId());
            }
        }
        Map<Long, Booking> bookingMap = new HashMap<>();
        Set<Long> subFieldIds = new HashSet<>();
        if (!bookingIds.isEmpty()) {
            for (Booking b : bookingRepository.findAllById(bookingIds)) {
                bookingMap.put(b.getId(), b);
                if (b.getSubFieldId() != null) {
                    subFieldIds.add(b.getSubFieldId());
                }
            }
        }

        Map<Long, SubField> subFieldMap = new HashMap<>();
        Set<Long> fieldIds = new HashSet<>();
        if (!subFieldIds.isEmpty()) {
            for (SubField sf : subFieldRepository.findAllById(subFieldIds)) {
                subFieldMap.put(sf.getId(), sf);
                if (sf.getFieldId() != null) {
                    fieldIds.add(sf.getFieldId());
                }
            }
        }

        Map<Long, Field> fieldMap = new HashMap<>();
        if (!fieldIds.isEmpty()) {
            for (Field f : fieldRepository.findAllById(fieldIds)) {
                fieldMap.put(f.getId(), f);
            }
        }

        // 3.2. Lọc theo kết quả đối soát (không trùng lặp giữa Hợp lệ & Chuyển dư) và từ khóa
        String statusFilter = status == null ? "" : status.trim().toUpperCase();
        String keyword = TextNormalizer.normalize(q);
        List<AdminTransactionResponse> result = new ArrayList<>();

        for (PaymentTransaction tx : transactions) {
            Booking booking = tx.getBookingId() != null ? bookingMap.get(tx.getBookingId()) : null;
            SubField subField = booking != null ? subFieldMap.get(booking.getSubFieldId()) : null;
            Field field = subField != null ? fieldMap.get(subField.getFieldId()) : null;

            Integer totalAmount = booking != null ? booking.getTotalAmount() : null;
            boolean isOverpaid = totalAmount != null && tx.getAmount() > totalAmount;

            if (!matchesTransactionStatus(tx.getStatus(), isOverpaid, statusFilter)) {
                continue;
            }
            if (!keyword.isEmpty() && !matchesTransactionKeyword(tx, booking, field, keyword)) {
                continue;
            }

            result.add(toTransactionResponse(tx, booking, subField, field, isOverpaid));
        }

        return result;
    }

    // ===== 4. HÀM PHỤ =====
    private void notifyFieldStatusChanged(Field saved, String previousStatus, String nextStatus) {
        if (previousStatus.equals(nextStatus)) {
            return;
        }
        if ("ACTIVE".equals(nextStatus) && "PENDING_APPROVAL".equals(previousStatus)) {
            notificationService.notifyUser(
                    saved.getOwnerId(),
                    "OWNER_FIELD_APPROVED",
                    "Cụm sân đã được duyệt hiển thị",
                    "Cụm sân \"" + saved.getName() + "\" đã được Quản trị viên duyệt và mở đặt lịch công khai.",
                    "/owner/field"
            );
            return;
        }
        if ("ACTIVE".equals(nextStatus)) {
            notificationService.notifyUser(
                    saved.getOwnerId(),
                    "OWNER_FIELD_REOPENED",
                    "Cụm sân đã được mở hiển thị lại",
                    "Cụm sân \"" + saved.getName() + "\" đã được Quản trị viên mở hiển thị lại trên SPORTHUB.",
                    "/owner/field"
            );
            return;
        }
        notificationService.notifyUser(
                saved.getOwnerId(),
                "OWNER_FIELD_HIDDEN",
                "Cụm sân đang tạm ẩn",
                "Cụm sân \"" + saved.getName() + "\" đã bị Quản trị viên tạm ẩn khỏi trang tìm kiếm.",
                "/owner/field"
        );
    }

    private boolean matchesFieldKeyword(Field field, User owner, String normalizedKeyword) {
        String ownerText = owner != null ? owner.getFullName() + " " + owner.getUsername() : "";
        String combined = TextNormalizer.normalize(
                field.getName() + " " + field.getWard() + " " + field.getStreetAddress() + " " + ownerText
        );
        return combined.contains(normalizedKeyword);
    }

    private boolean matchesTransactionStatus(String txStatus, boolean isOverpaid, String statusFilter) {
        if (statusFilter.isEmpty()) {
            return true;
        }
        if ("ABNORMAL".equals(statusFilter)) {
            return !"CONFIRMED".equals(txStatus) || isOverpaid;
        }
        if ("OVERPAID".equals(statusFilter)) {
            return "CONFIRMED".equals(txStatus) && isOverpaid;
        }
        if ("CONFIRMED".equals(statusFilter)) {
            return "CONFIRMED".equals(txStatus) && !isOverpaid;
        }
        return statusFilter.equals(txStatus);
    }

    private boolean matchesTransactionKeyword(
            PaymentTransaction tx, Booking booking, Field field, String normalizedKeyword
    ) {
        String combined = TextNormalizer.normalize(
                (tx.getTransactionRef() != null ? tx.getTransactionRef() : "") + " " +
                        (tx.getBookingCode() != null ? tx.getBookingCode() : "") + " " +
                        (tx.getContent() != null ? tx.getContent() : "") + " " +
                        (booking != null && booking.getCustomerName() != null ? booking.getCustomerName() : "") + " " +
                        (booking != null && booking.getCustomerPhone() != null ? booking.getCustomerPhone() : "") + " " +
                        (field != null && field.getName() != null ? field.getName() : "")
        );
        return combined.contains(normalizedKeyword);
    }

    private AdminTransactionResponse toTransactionResponse(
            PaymentTransaction tx, Booking booking, SubField subField, Field field, boolean isOverpaid
    ) {
        return new AdminTransactionResponse(
                tx.getId(),
                tx.getTransactionRef(),
                tx.getBookingId(),
                tx.getBookingCode(),
                tx.getAmount(),
                booking != null ? booking.getTotalAmount() : null,
                booking != null ? booking.getDepositAmount() : null,
                booking != null ? booking.getPaidAmount() : null,
                booking != null ? booking.getStatus() : null,
                booking != null ? booking.getPaymentStatus() : null,
                tx.getContent(),
                tx.getStatus(),
                isOverpaid,
                tx.getReceivedAt(),
                booking != null ? booking.getCustomerName() : null,
                booking != null ? booking.getCustomerPhone() : null,
                booking != null ? booking.getCustomerEmail() : null,
                field != null ? field.getName() : null,
                subField != null ? subField.getName() : null,
                booking != null ? booking.getBookingDate() : null,
                booking != null ? ScheduleTimeUtils.formatTime(booking.getStartTime()) : null,
                booking != null ? ScheduleTimeUtils.formatTime(booking.getEndTime()) : null
        );
    }

    private AdminFieldResponse toFieldResponse(
            Field field, User owner, int activeSub, int totalSub, long confirmedCount
    ) {
        return new AdminFieldResponse(
                field.getId(),
                field.getName(),
                field.getWard(),
                FieldService.formatFullAddress(field),
                field.getPhone(),
                field.getRating(),
                field.getReviewsCount(),
                field.getStatus(),
                field.getOwnerId(),
                owner != null ? owner.getFullName() : "Không rõ",
                owner != null ? owner.getUsername() : "",
                owner != null ? owner.getPhone() : "",
                owner != null ? owner.getStatus() : "",
                activeSub,
                totalSub,
                confirmedCount
        );
    }
}