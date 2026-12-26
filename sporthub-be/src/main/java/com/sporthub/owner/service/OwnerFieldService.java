package com.sporthub.owner.service;

import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.field.service.FieldCacheService;
import com.sporthub.notification.service.NotificationService;
import com.sporthub.owner.dto.request.SaveFieldRequest;
import com.sporthub.owner.dto.response.OwnerFieldConfigResponse;
import com.sporthub.owner.dto.response.OwnerFieldOptionResponse;
import com.sporthub.user.entity.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class OwnerFieldService {

    private final OwnerAccessService ownerAccessService;
    private final FieldRepository fieldRepository;
    private final SubFieldRepository subFieldRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final FieldCacheService fieldCacheService;
    private final NotificationService notificationService;

    public OwnerFieldService(
            OwnerAccessService ownerAccessService,
            FieldRepository fieldRepository,
            SubFieldRepository subFieldRepository,
            PricingRuleRepository pricingRuleRepository,
            FieldCacheService fieldCacheService,
            NotificationService notificationService
    ) {
        this.ownerAccessService = ownerAccessService;
        this.fieldRepository = fieldRepository;
        this.subFieldRepository = subFieldRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.fieldCacheService = fieldCacheService;
        this.notificationService = notificationService;
    }

    // ===== 1. LẤY DANH SÁCH CƠ SỞ CHO BỘ CHUYỂN CƠ SỞ (FIELD SWITCHER) =====
    @Transactional(readOnly = true)
    public List<OwnerFieldOptionResponse> getOwnerFields(Long ownerId) {
        ownerAccessService.verifyActiveOwner(ownerId);

        List<Field> fields = fieldRepository.findByOwnerIdOrderByIdAsc(ownerId);
        if (fields.isEmpty()) {
            return List.of();
        }

        List<Long> fieldIds = fields.stream().map(Field::getId).toList();
        Map<Long, Integer> totalSubMap = new HashMap<>();
        Map<Long, Integer> activeSubMap = new HashMap<>();
        for (SubField sf : subFieldRepository.findByFieldIdInAndStatusNotOrderByFieldIdAscNameAsc(fieldIds, "DELETED")) {
            totalSubMap.merge(sf.getFieldId(), 1, Integer::sum);
            if ("ACTIVE".equals(sf.getStatus())) {
                activeSubMap.merge(sf.getFieldId(), 1, Integer::sum);
            }
        }

        Map<Long, Integer> activePricingMap = new HashMap<>();
        for (PricingRule rule : pricingRuleRepository.findByFieldIdIn(fieldIds)) {
            if (Boolean.TRUE.equals(rule.getIsActive())) {
                activePricingMap.merge(rule.getFieldId(), 1, Integer::sum);
            }
        }

        List<OwnerFieldOptionResponse> result = new ArrayList<>();
        for (Field field : fields) {
            result.add(toFieldOptionResponse(
                    field,
                    activeSubMap.getOrDefault(field.getId(), 0),
                    totalSubMap.getOrDefault(field.getId(), 0),
                    activePricingMap.getOrDefault(field.getId(), 0)
            ));
        }
        return result;
    }

    // ===== 2. LẤY TRỌN CẤU HÌNH CỦA 1 CƠ SỞ (THÔNG TIN + SÂN CON + BẢNG GIÁ) =====
    @Transactional(readOnly = true)
    public OwnerFieldConfigResponse getFieldConfig(Long ownerId, Long fieldId) {
        ownerAccessService.verifyActiveOwner(ownerId);
        Field field = ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);
        return buildFieldConfig(field);
    }

    // ===== 3. TẠO CƠ SỞ ĐẦU TIÊN (CHỈ MỞ KHI CHỦ SÂN ĐANG CÓ 0 CƠ SỞ; CƠ SỞ 2+ DO ADMIN CẤP) =====
    @Transactional
    public OwnerFieldConfigResponse createFirstField(Long ownerId, SaveFieldRequest request) {
        ownerAccessService.verifyActiveOwner(ownerId);

        if (fieldRepository.countByOwnerId(ownerId) > 0) {
            throw new IllegalStateException(
                    "Bạn đã có cơ sở sân bóng. Để mở thêm chi nhánh mới, vui lòng gửi yêu cầu tới Quản trị viên SPORTHUB."
            );
        }

        Field field = new Field();
        field.setOwnerId(ownerId);
        applyFieldRequest(field, request);
        field.setRating(new BigDecimal("5.0"));
        field.setReviewsCount(0);
        field.setStatus("PENDING_APPROVAL");

        Field saved = fieldRepository.save(field);
        return buildFieldConfig(saved);
    }

    // ===== 4. CẬP NHẬT THÔNG TIN CƠ SỞ (GIỮ NGUYÊN status CỦA ADMIN + XÓA CACHE REDIS) =====
    @Transactional
    public OwnerFieldConfigResponse updateField(Long ownerId, Long fieldId, SaveFieldRequest request) {
        ownerAccessService.verifyActiveOwner(ownerId);
        Field field = ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);

        applyFieldRequest(field, request);
        Field saved = fieldRepository.save(field);
        fieldCacheService.evictAll();
        return buildFieldConfig(saved);
    }

    // ===== 4B. GỬI YÊU CẦU DUYỆT HIỂN THỊ CÔNG KHAI KHI ĐÃ ĐỦ SÂN CON & BẢNG GIÁ =====
    @Transactional
    public void requestPublicApproval(Long ownerId, Long fieldId) {
        User owner = ownerAccessService.verifyActiveOwner(ownerId);
        Field field = ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);

        if (!"PENDING_APPROVAL".equals(field.getStatus())) {
            throw new IllegalStateException(
                    "Chỉ sân đang ở trạng thái chờ duyệt mới có thể gửi yêu cầu duyệt hiển thị."
            );
        }
        if (!subFieldRepository.existsByFieldIdAndStatus(fieldId, "ACTIVE")) {
            throw new IllegalStateException(
                    "Vui lòng thiết lập tối thiểu 1 sân con đang mở trước khi gửi duyệt hiển thị."
            );
        }
        if (!pricingRuleRepository.existsByFieldIdAndIsActiveTrue(fieldId)) {
            throw new IllegalStateException(
                    "Vui lòng thiết lập tối thiểu 1 khung giá đang bật trước khi gửi duyệt hiển thị."
            );
        }

        notificationService.notifyAllAdmins(
                "ADMIN_FIELD_PENDING",
                "Sân mới sẵn sàng duyệt hiển thị",
                "Chủ sân " + owner.getFullName() + " đã hoàn tất sân con & bảng giá cho sân \""
                        + field.getName() + "\" (" + field.getWard() + ") và đề nghị duyệt hiển thị công khai.",
                "/admin/fields?status=PENDING_APPROVAL"
        );
    }

    // ===== 5. CÁC HÀM PHỤ TRỢ =====
    public static void applyFieldRequest(Field field, SaveFieldRequest request) {
        field.setName(request.getName().trim());
        field.setStreetAddress(request.getStreetAddress().trim());
        field.setWard(request.getWard().trim());
        String city = ScheduleTimeUtils.trimToNull(request.getCity());
        field.setCity(city == null ? "TP.HCM" : city);
        field.setLegacyArea(ScheduleTimeUtils.trimToNull(request.getLegacyArea()));
        field.setPhone(request.getPhone().trim());
        field.setCoverImage(ScheduleTimeUtils.trimToNull(request.getCoverImage()));
        field.setGoogleMapsUrl(ScheduleTimeUtils.trimToNull(request.getGoogleMapsUrl()));
    }

    private OwnerFieldConfigResponse buildFieldConfig(Field field) {
        List<SubField> subFieldEntities = subFieldRepository.findByFieldIdAndStatusNotOrderByNameAsc(field.getId(), "DELETED");
        List<PricingRule> ruleEntities = pricingRuleRepository
                .findByFieldIdOrderByFieldTypeAscStartTimeAsc(field.getId());

        int activeSub = (int) subFieldEntities.stream().filter(sf -> "ACTIVE".equals(sf.getStatus())).count();
        int activeRules = (int) ruleEntities.stream().filter(r -> Boolean.TRUE.equals(r.getIsActive())).count();

        return new OwnerFieldConfigResponse(
                toFieldOptionResponse(field, activeSub, subFieldEntities.size(), activeRules),
                subFieldEntities.stream().map(OwnerSubFieldService::toResponse).toList(),
                ruleEntities.stream().map(OwnerPricingService::toResponse).toList()
        );
    }

    private OwnerFieldOptionResponse toFieldOptionResponse(
            Field field,
            int activeSubFields,
            int totalSubFields,
            int activePricingRules
    ) {
        return new OwnerFieldOptionResponse(
                field.getId(),
                field.getName(),
                field.getStreetAddress(),
                field.getWard(),
                field.getCity(),
                field.getLegacyArea(),
                field.getPhone(),
                field.getCoverImage(),
                field.getGoogleMapsUrl(),
                field.getRating(),
                field.getReviewsCount(),
                field.getStatus(),
                activeSubFields,
                totalSubFields,
                activePricingRules
        );
    }
}