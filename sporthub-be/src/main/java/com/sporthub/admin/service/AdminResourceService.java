package com.sporthub.admin.service;

import com.sporthub.admin.dto.AdminFieldResponse;
import com.sporthub.admin.dto.AdminTransactionResponse;
import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.TextNormalizer;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldCacheService;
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
    private final SubFieldRepository subFieldRepository;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final FieldCacheService fieldCacheService;

    public AdminResourceService(
            AdminService adminService,
            FieldRepository fieldRepository,
            SubFieldRepository subFieldRepository,
            UserRepository userRepository,
            BookingRepository bookingRepository,
            PaymentTransactionRepository paymentTransactionRepository,
            FieldCacheService fieldCacheService
    ) {
        this.adminService = adminService;
        this.fieldRepository = fieldRepository;
        this.subFieldRepository = subFieldRepository;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.paymentTransactionRepository = paymentTransactionRepository;
        this.fieldCacheService = fieldCacheService;
    }

    // ===== 1. LẤY DANH SÁCH TOÀN BỘ CỤM SÂN KÈM CHỦ SÂN & THỐNG KÊ =====
    @Transactional(readOnly = true)
    public List<AdminFieldResponse> getFields(Long adminId, Boolean activeFilter, String q) {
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
            totalSubMap.merge(sf.getFieldId(), 1, Integer::sum);
            if ("ACTIVE".equals(sf.getStatus())) {
                activeSubMap.merge(sf.getFieldId(), 1, Integer::sum);
            }
        }

        Map<Long, Long> bookingCountMap = new HashMap<>();
        for (BookingRepository.FieldBookingCountRow row : bookingRepository.countConfirmedBookingsByField()) {
            bookingCountMap.put(row.getFieldId(), row.getBookingCount());
        }

        // 1.2. Lọc theo trạng thái & từ khóa (tên sân, phường, chủ sân)
        String keyword = TextNormalizer.normalize(q);
        List<AdminFieldResponse> result = new ArrayList<>();

        for (Field field : fields) {
            boolean isFieldActive = Boolean.TRUE.equals(field.getIsActive());
            if (activeFilter != null && activeFilter != isFieldActive) {
                continue;
            }

            User owner = ownerMap.get(field.getOwnerId());
            if (!keyword.isEmpty() && !matchesFieldKeyword(field, owner, keyword)) {
                continue;
            }

            result.add(toFieldResponse(
                    field,
                    owner,
                    activeSubMap.getOrDefault(field.getId(), 0),
                    totalSubMap.getOrDefault(field.getId(), 0),
                    bookingCountMap.getOrDefault(field.getId(), 0L)
            ));
        }

        return result;
    }

    // ===== 2. ẨN HOẶC MỞ LẠI CỤM SÂN + XÓA CACHE REDIS NGAY LẬP TỨC =====
    @Transactional
    public AdminFieldResponse updateFieldActive(Long adminId, Long fieldId, boolean isActive) {
        adminService.verifyActiveAdmin(adminId);

        Field field = fieldRepository.findById(fieldId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy cụm sân."));

        field.setIsActive(isActive);
        Field saved = fieldRepository.save(field);

        // Xóa cache sân nổi bật & danh sách phường trên Redis để trang công khai cập nhật ngay
        fieldCacheService.evictAll();

        User owner = userRepository.findById(saved.getOwnerId()).orElse(null);
        int totalSub = 0;
        int activeSub = 0;
        for (SubField sf : subFieldRepository.findAll()) {
            if (saved.getId().equals(sf.getFieldId())) {
                totalSub++;
                if ("ACTIVE".equals(sf.getStatus())) {
                    activeSub++;
                }
            }
        }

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

        Set<Long> bookingIds = new HashSet<>();
        for (PaymentTransaction tx : transactions) {
            if (tx.getBookingId() != null) {
                bookingIds.add(tx.getBookingId());
            }
        }
        Map<Long, Booking> bookingMap = new HashMap<>();
        for (Booking b : bookingRepository.findAllById(bookingIds)) {
            bookingMap.put(b.getId(), b);
        }

        String statusFilter = status == null ? "" : status.trim().toUpperCase();
        String keyword = TextNormalizer.normalize(q);
        List<AdminTransactionResponse> result = new ArrayList<>();

        for (PaymentTransaction tx : transactions) {
            Booking booking = tx.getBookingId() != null ? bookingMap.get(tx.getBookingId()) : null;
            Integer totalAmount = booking != null ? booking.getTotalAmount() : null;
            boolean isOverpaid = totalAmount != null && tx.getAmount() > totalAmount;
            boolean isAbnormal = !"CONFIRMED".equals(tx.getStatus()) || isOverpaid;

            if ("ABNORMAL".equals(statusFilter) && !isAbnormal) {
                continue;
            }
            if (!statusFilter.isEmpty() && !"ABNORMAL".equals(statusFilter) && !statusFilter.equals(tx.getStatus())) {
                continue;
            }
            if (!keyword.isEmpty() && !matchesTransactionKeyword(tx, keyword)) {
                continue;
            }

            result.add(new AdminTransactionResponse(
                    tx.getId(),
                    tx.getTransactionRef(),
                    tx.getBookingId(),
                    tx.getBookingCode(),
                    tx.getAmount(),
                    totalAmount,
                    booking != null ? booking.getPaidAmount() : null,
                    booking != null ? booking.getStatus() : null,
                    tx.getContent(),
                    tx.getStatus(),
                    isOverpaid,
                    tx.getReceivedAt()
            ));
        }

        return result;
    }

    // ===== 4. HÀM PHỤ =====
    private boolean matchesFieldKeyword(Field field, User owner, String normalizedKeyword) {
        String ownerText = owner != null ? owner.getFullName() + " " + owner.getUsername() : "";
        String combined = TextNormalizer.normalize(
                field.getName() + " " + field.getWard() + " " + field.getStreetAddress() + " " + ownerText
        );
        return combined.contains(normalizedKeyword);
    }

    private boolean matchesTransactionKeyword(PaymentTransaction tx, String normalizedKeyword) {
        String combined = TextNormalizer.normalize(
                (tx.getTransactionRef() != null ? tx.getTransactionRef() : "") + " " +
                        (tx.getBookingCode() != null ? tx.getBookingCode() : "") + " " +
                        (tx.getContent() != null ? tx.getContent() : "")
        );
        return combined.contains(normalizedKeyword);
    }

    private AdminFieldResponse toFieldResponse(
            Field field, User owner, int activeSub, int totalSub, long confirmedCount
    ) {
        List<String> addressParts = new ArrayList<>();
        if (field.getStreetAddress() != null && !field.getStreetAddress().isBlank()) {
            addressParts.add(field.getStreetAddress().trim());
        }
        if (field.getWard() != null && !field.getWard().isBlank()) {
            addressParts.add(field.getWard().trim());
        }
        if (field.getCity() != null && !field.getCity().isBlank()) {
            addressParts.add(field.getCity().trim());
        }

        return new AdminFieldResponse(
                field.getId(),
                field.getName(),
                field.getWard(),
                String.join(", ", addressParts),
                field.getPhone(),
                field.getRating(),
                field.getReviewsCount(),
                Boolean.TRUE.equals(field.getIsActive()),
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