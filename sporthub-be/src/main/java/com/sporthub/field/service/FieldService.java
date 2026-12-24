package com.sporthub.field.service;

import com.sporthub.field.dto.FieldResponse;
import com.sporthub.field.dto.WardOptionResponse;
import com.sporthub.field.entity.Field;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.FieldSpecification;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class FieldService {

    public static final List<String> FIELD_TYPE_ORDER = List.of("Sân 5", "Sân 7", "Sân 11");

    private static final Sort DEFAULT_FIELD_SORT = Sort.by(
            Sort.Order.desc("rating"),
            Sort.Order.desc("reviewsCount")
    );

    private final FieldRepository fieldRepository;
    private final SubFieldRepository subFieldRepository;
    private final FieldCacheService fieldCacheService;

    public FieldService(
            FieldRepository fieldRepository,
            SubFieldRepository subFieldRepository,
            FieldCacheService fieldCacheService
    ) {
        this.fieldRepository = fieldRepository;
        this.subFieldRepository = subFieldRepository;
        this.fieldCacheService = fieldCacheService;
    }

    // ===== 1. LẤY DANH SÁCH SÂN BÓNG (TÌM KIẾM 2 TẦNG + LỌC LỊCH TRỐNG) =====
    @Transactional(readOnly = true)
    public List<FieldResponse> getFields(
            String q,
            List<String> wards,
            List<String> types,
            LocalDate date,
            LocalTime time
    ) {
        ZonedDateTime nowVn = ScheduleTimeUtils.nowVn();
        LocalDate targetDate = null;

        // Chỉ kích hoạt lọc lịch trống khi người dùng truyền date hoặc time
        if (date != null || time != null) {
            targetDate = date != null ? date : nowVn.toLocalDate();
            // Ngày trong quá khứ không thể có ca trống
            if (targetDate.isBefore(nowVn.toLocalDate())) {
                return List.of();
            }
        }

        Specification<Field> strictSpec = FieldSpecification.buildStrictFilter(
                q, wards, types, targetDate, time, nowVn
        );
        List<Field> fields = fieldRepository.findAll(strictSpec, DEFAULT_FIELD_SORT);

        // Chỉ khi Tầng 1 không có kết quả và từ khóa hợp lệ mới kích hoạt Tầng 2 (chữa lỗi chính tả)
        if (fields.isEmpty() && FieldSpecification.canUseFuzzyFallback(q)) {
            Specification<Field> fuzzySpec = FieldSpecification.buildFuzzyFilter(
                    q, wards, types, targetDate, time, nowVn
            );
            fields = fieldRepository.findAll(fuzzySpec);
        }

        return mapFieldsToResponses(fields);
    }

    // ===== 2. LẤY DANH SÁCH PHƯỜNG/XÃ ĐANG CÓ SÂN (ƯU TIÊN CACHE REDIS 10 PHÚT) =====
    @Transactional(readOnly = true)
    public List<WardOptionResponse> getWardOptions() {
        List<WardOptionResponse> cached = fieldCacheService.getWardOptions();
        if (cached != null) {
            return cached;
        }
        List<WardOptionResponse> result = fieldRepository.findWardOptions();
        fieldCacheService.saveWardOptions(result);
        return result;
    }

    // ===== 3. LẤY TOP 3 SÂN BÓNG NỔI BẬT CHO TRANG CHỦ (ƯU TIÊN CACHE REDIS 10 PHÚT) =====
    @Transactional(readOnly = true)
    public List<FieldResponse> getFeaturedFields() {
        List<FieldResponse> cached = fieldCacheService.getFeaturedFields();
        if (cached != null) {
            return cached;
        }
        List<Field> featuredFields = fieldRepository
                .findTop3ByStatusAndRatingGreaterThanEqualOrderByReviewsCountDescRatingDesc(
                        "ACTIVE", new BigDecimal("4.0")
                );
        List<FieldResponse> result = mapFieldsToResponses(featuredFields);
        fieldCacheService.saveFeaturedFields(result);
        return result;
    }

    // ===== 4. GOM LOẠI SÂN TỪ SUB_FIELDS (1 QUERY) & CHUYỂN SANG DTO =====
    private List<FieldResponse> mapFieldsToResponses(List<Field> fields) {
        if (fields.isEmpty()) {
            return List.of();
        }

        List<Long> fieldIds = fields.stream().map(Field::getId).toList();
        Map<Long, List<String>> fieldTypesByFieldId = loadSortedFieldTypes(fieldIds);

        return fields.stream()
                .map(field -> mapToResponse(field, fieldTypesByFieldId.getOrDefault(field.getId(), List.of())))
                .toList();
    }

    // Dùng chung trong gói field.service (cả FieldService và FieldDetailService)
    Map<Long, List<String>> loadSortedFieldTypes(List<Long> fieldIds) {
        Map<Long, List<String>> result = new HashMap<>();

        for (SubFieldRepository.FieldTypeRow row : subFieldRepository.findActiveFieldTypesByFieldIds(fieldIds)) {
            result.computeIfAbsent(row.getFieldId(), key -> new ArrayList<>())
                    .add(row.getFieldType());
        }

        Comparator<String> typeComparator = Comparator.comparingInt(type -> {
            int idx = FIELD_TYPE_ORDER.indexOf(type);
            return idx == -1 ? Integer.MAX_VALUE : idx;
        });
        result.values().forEach(list -> list.sort(typeComparator));

        return result;
    }

    public static String formatFullAddress(Field field) {
        return Stream.of(field.getStreetAddress(), field.getWard(), field.getCity())
                .filter(part -> part != null && !part.isBlank())
                .map(String::trim)
                .collect(Collectors.joining(", "));
    }

    private FieldResponse mapToResponse(Field field, List<String> fieldTypes) {
        return new FieldResponse(
                field.getId(),
                field.getName(),
                formatFullAddress(field),
                field.getWard(),
                field.getLegacyArea(),
                field.getPhone(),
                field.getRating(),
                field.getReviewsCount(),
                field.getCoverImage(),
                field.getGoogleMapsUrl(),
                fieldTypes
        );
    }
}