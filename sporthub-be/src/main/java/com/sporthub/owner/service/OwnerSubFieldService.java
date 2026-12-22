package com.sporthub.owner.service;

import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldCacheService;
import com.sporthub.owner.dto.request.SaveSubFieldRequest;
import com.sporthub.owner.dto.response.OwnerSubFieldResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class OwnerSubFieldService {

    private final OwnerAccessService ownerAccessService;
    private final SubFieldRepository subFieldRepository;
    private final FieldCacheService fieldCacheService;

    public OwnerSubFieldService(
            OwnerAccessService ownerAccessService,
            SubFieldRepository subFieldRepository,
            FieldCacheService fieldCacheService
    ) {
        this.ownerAccessService = ownerAccessService;
        this.subFieldRepository = subFieldRepository;
        this.fieldCacheService = fieldCacheService;
    }

    // ===== 1. THÊM SÂN CON MỚI =====
    @Transactional
    public OwnerSubFieldResponse createSubField(Long ownerId, Long fieldId, SaveSubFieldRequest request) {
        ownerAccessService.verifyActiveOwner(ownerId);
        ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);

        String name = request.getName().trim();
        if (subFieldRepository.existsByFieldIdAndNameIgnoreCase(fieldId, name)) {
            throw new IllegalStateException("Tên sân con đã tồn tại trong cơ sở này.");
        }

        SubField sf = new SubField();
        sf.setFieldId(fieldId);
        sf.setName(name);
        sf.setFieldType(request.getFieldType().trim());
        sf.setStatus(request.getStatus() == null || request.getStatus().isBlank()
                ? "ACTIVE" : request.getStatus().trim());

        SubField saved = subFieldRepository.save(sf);
        fieldCacheService.evictAll();
        return toResponse(saved);
    }

    // ===== 2. CẬP NHẬT SÂN CON (TÊN / LOẠI SÂN / HOẠT ĐỘNG - BẢO TRÌ) =====
    @Transactional
    public OwnerSubFieldResponse updateSubField(Long ownerId, Long subFieldId, SaveSubFieldRequest request) {
        ownerAccessService.verifyActiveOwner(ownerId);

        SubField sf = subFieldRepository.findById(subFieldId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy sân con."));
        ownerAccessService.getOwnedFieldOrThrow(ownerId, sf.getFieldId());

        String name = request.getName().trim();
        for (SubField sibling : subFieldRepository.findByFieldIdOrderByNameAsc(sf.getFieldId())) {
            if (!Objects.equals(sibling.getId(), sf.getId()) && sibling.getName().equalsIgnoreCase(name)) {
                throw new IllegalStateException("Tên sân con đã tồn tại trong cơ sở này.");
            }
        }

        sf.setName(name);
        sf.setFieldType(request.getFieldType().trim());
        if (request.getStatus() != null && !request.getStatus().isBlank()) {
            sf.setStatus(request.getStatus().trim());
        }

        SubField saved = subFieldRepository.save(sf);
        fieldCacheService.evictAll();
        return toResponse(saved);
    }

    // ===== 3. CHUYỂN ENTITY SANG DTO (DÙNG CHUNG TRONG PACKAGE owner.service) =====
    static OwnerSubFieldResponse toResponse(SubField sf) {
        return new OwnerSubFieldResponse(
                sf.getId(), sf.getFieldId(), sf.getName(), sf.getFieldType(), sf.getStatus()
        );
    }
}