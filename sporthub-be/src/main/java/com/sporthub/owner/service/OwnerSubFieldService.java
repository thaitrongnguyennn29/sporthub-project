package com.sporthub.owner.service;

import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldCacheService;
import com.sporthub.owner.dto.request.SaveSubFieldRequest;
import com.sporthub.owner.dto.response.OwnerSubFieldResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZonedDateTime;
import java.util.NoSuchElementException;

@Service
public class OwnerSubFieldService {

    private final OwnerAccessService ownerAccessService;
    private final SubFieldRepository subFieldRepository;
    private final BookingRepository bookingRepository;
    private final FieldCacheService fieldCacheService;

    public OwnerSubFieldService(
            OwnerAccessService ownerAccessService,
            SubFieldRepository subFieldRepository,
            BookingRepository bookingRepository,
            FieldCacheService fieldCacheService
    ) {
        this.ownerAccessService = ownerAccessService;
        this.subFieldRepository = subFieldRepository;
        this.bookingRepository = bookingRepository;
        this.fieldCacheService = fieldCacheService;
    }

    // ===== 1. THÊM SÂN CON MỚI (LUÔN MẶC ĐỊNH ACTIVE) =====
    @Transactional
    public OwnerSubFieldResponse createSubField(Long ownerId, Long fieldId, SaveSubFieldRequest request) {
        ownerAccessService.verifyActiveOwner(ownerId);
        ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);

        String name = request.getName().trim();
        if (subFieldRepository.existsByFieldIdAndNameIgnoreCaseAndStatusNot(fieldId, name, "DELETED")) {
            throw new IllegalStateException("Tên sân con đã tồn tại trong cơ sở này.");
        }

        SubField sf = new SubField();
        sf.setFieldId(fieldId);
        sf.setName(name);
        sf.setFieldType(request.getFieldType().trim());
        sf.setStatus("ACTIVE");

        SubField saved = subFieldRepository.save(sf);
        fieldCacheService.evictAll();
        return toResponse(saved);
    }

    // ===== 2. ĐỔI TRẠNG THÁI HOẠT ĐỘNG <-> BẢO TRÌ (KHÔNG CHO SỬA TÊN / LOẠI SÂN) =====
    @Transactional
    public OwnerSubFieldResponse updateSubField(Long ownerId, Long subFieldId, SaveSubFieldRequest request) {
        ownerAccessService.verifyActiveOwner(ownerId);

        SubField sf = subFieldRepository.findById(subFieldId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy sân con."));
        ownerAccessService.getOwnedFieldOrThrow(ownerId, sf.getFieldId());

        if ("DELETED".equals(sf.getStatus())) {
            throw new IllegalStateException("Sân con này đã bị xóa, không thể cập nhật.");
        }

        if (request.getStatus() == null || request.getStatus().isBlank()) {
            throw new IllegalArgumentException("Vui lòng chọn trạng thái sân con.");
        }

        String nextStatus = request.getStatus().trim();
        if (nextStatus.equals(sf.getStatus())) {
            return toResponse(sf);
        }

        sf.setStatus(nextStatus);
        SubField saved = subFieldRepository.save(sf);
        fieldCacheService.evictAll();
        return toResponse(saved);
    }

    // ===== 3. XÓA MỀM SÂN CON (DELETED — CHẶN NẾU CÒN ĐƠN SẮP ĐÁ) =====
    @Transactional
    public void deleteSubField(Long ownerId, Long subFieldId) {
        ownerAccessService.verifyActiveOwner(ownerId);

        SubField sf = subFieldRepository.findById(subFieldId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy sân con."));
        ownerAccessService.getOwnedFieldOrThrow(ownerId, sf.getFieldId());

        if ("DELETED".equals(sf.getStatus())) {
            return;
        }

        ZonedDateTime nowVn = ScheduleTimeUtils.nowVn();
        boolean hasUpcoming = bookingRepository.existsUpcomingActiveBookingForSubField(
                sf.getId(),
                nowVn.toLocalDate(),
                nowVn.toLocalTime(),
                nowVn.toOffsetDateTime()
        );
        if (hasUpcoming) {
            throw new IllegalStateException(
                    "Sân con đang có đơn đặt chưa đá, vui lòng xử lý đơn hoặc chuyển sang bảo trì trước khi xóa."
            );
        }

        sf.setStatus("DELETED");
        subFieldRepository.save(sf);
        fieldCacheService.evictAll();
    }

    // ===== 4. CHUYỂN ENTITY SANG DTO (DÙNG CHUNG TRONG PACKAGE owner.service) =====
    static OwnerSubFieldResponse toResponse(SubField sf) {
        return new OwnerSubFieldResponse(
                sf.getId(), sf.getFieldId(), sf.getName(), sf.getFieldType(), sf.getStatus()
        );
    }
}