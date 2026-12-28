package com.sporthub.field.service;

import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.dto.FieldResponse;
import com.sporthub.field.dto.WardOptionResponse;
import com.sporthub.field.entity.Field;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.SubFieldRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho FieldService (tìm kiếm sân 2 tầng, lọc ngày, danh sách phường và Top 3 sân nổi bật có cache Redis)
@ExtendWith(MockitoExtension.class)
class FieldServiceTest {

    @Mock
    private FieldRepository fieldRepository;
    @Mock
    private SubFieldRepository subFieldRepository;
    @Mock
    private FieldCacheService fieldCacheService;

    private FieldService fieldService;

    // Chạy trước mỗi ca test: lắp các kho giả và cache giả vào FieldService thật
    @BeforeEach
    void setUp() {
        fieldService = new FieldService(fieldRepository, subFieldRepository, fieldCacheService);
    }

    // Hàm phụ: tạo nhanh 1 sân bóng đang hoạt động giả trong RAM
    private Field buildField(Long id, String name) {
        Field f = new Field();
        f.setId(id);
        f.setName(name);
        f.setStreetAddress("123 Võ Văn Ngân");
        f.setWard("Phường Bình Thọ");
        f.setCity("TP.HCM");
        f.setLegacyArea("Thủ Đức");
        f.setPhone("0901234567");
        f.setRating(new BigDecimal("4.8"));
        f.setReviewsCount(120);
        f.setStatus("ACTIVE");
        return f;
    }

    // Hàm phụ: tạo dòng dữ liệu loại sân giả (Sân 5, Sân 7, Sân 11) trả về từ câu truy vấn
    private SubFieldRepository.FieldTypeRow typeRow(Long fieldId, String type) {
        return new SubFieldRepository.FieldTypeRow() {
            @Override
            public Long getFieldId() {
                return fieldId;
            }

            @Override
            public String getFieldType() {
                return type;
            }
        };
    }

    // Tìm sân với ngày trong quá khứ: trả danh sách rỗng ngay, không cần truy vấn DB
    @Test
    void getFields_pastDate_returnsEmptyWithoutQueryingDatabase() {
        LocalDate yesterday = ScheduleTimeUtils.nowVn().toLocalDate().minusDays(1);

        List<FieldResponse> res = fieldService.getFields("Thu Duc", null, null, yesterday, null);

        assertTrue(res.isEmpty());
        verify(fieldRepository, never()).findAll(ArgumentMatchers.<Specification<Field>>any(), any(Sort.class));
    }

    // Tìm sân Tầng 1 khớp chính xác: ghép địa chỉ đầy đủ, sắp xếp loại sân tăng dần (5 -> 7 -> 11) và không gọi Tầng 2
    @Test
    void getFields_strictMatch_sortsFieldTypesAndFormatsFullAddress() {
        Field field = buildField(1L, "Sân Chảo Lửa");
        when(fieldRepository.findAll(ArgumentMatchers.<Specification<Field>>any(), any(Sort.class)))
                .thenReturn(List.of(field));
        when(subFieldRepository.findActiveFieldTypesByFieldIds(List.of(1L)))
                .thenReturn(List.of(typeRow(1L, "Sân 11"), typeRow(1L, "Sân 5"), typeRow(1L, "Sân 7")));

        List<FieldResponse> res = fieldService.getFields("Chảo Lửa", null, null, null, null);

        assertEquals(1, res.size());
        assertEquals("123 Võ Văn Ngân, Phường Bình Thọ, TP.HCM", res.getFirst().address());
        assertEquals(List.of("Sân 5", "Sân 7", "Sân 11"), res.getFirst().fieldTypes());
        verify(fieldRepository, never()).findAll(ArgumentMatchers.<Specification<Field>>any());
    }

    // Tìm sân Tầng 1 không ra kết quả với từ gõ sai ("chao luo"): tự động chuyển sang tìm mờ Tầng 2 (pg_trgm)
    @Test
    void getFields_emptyStrictWithLongQuery_triggersFuzzyFallback() {
        Field field = buildField(2L, "Sân Chảo Lửa");
        when(fieldRepository.findAll(ArgumentMatchers.<Specification<Field>>any(), any(Sort.class)))
                .thenReturn(List.of());
        when(fieldRepository.findAll(ArgumentMatchers.<Specification<Field>>any()))
                .thenReturn(List.of(field));
        when(subFieldRepository.findActiveFieldTypesByFieldIds(List.of(2L)))
                .thenReturn(List.of(typeRow(2L, "Sân 5")));

        List<FieldResponse> res = fieldService.getFields("chao luo", null, null, null, null);

        assertEquals(1, res.size());
        assertEquals("Sân Chảo Lửa", res.getFirst().name());
        verify(fieldRepository).findAll(ArgumentMatchers.<Specification<Field>>any());
    }

    // Lấy danh sách phường/xã: dùng cache Redis nếu có (không hỏi DB), nếu chưa có cache thì truy vấn DB rồi lưu cache
    @Test
    void getWardOptions_usesCacheOnHitAndPopulatesOnMiss() {
        List<WardOptionResponse> cached = List.of(new WardOptionResponse("Bến Nghé", "Quận 1", "TP.HCM", 5L));
        when(fieldCacheService.getWardOptions()).thenReturn(cached);
        assertEquals(cached, fieldService.getWardOptions());
        verify(fieldRepository, never()).findWardOptions();

        when(fieldCacheService.getWardOptions()).thenReturn(null);
        when(fieldRepository.findWardOptions()).thenReturn(cached);
        assertEquals(cached, fieldService.getWardOptions());
        verify(fieldCacheService).saveWardOptions(cached);
    }

    // Lấy Top 3 sân nổi bật: khi cache trống thì truy vấn DB rồi lưu cache; lần gọi sau lấy trực tiếp từ cache
    @Test
    void getFeaturedFields_usesCacheOnHitAndPopulatesOnMiss() {
        Field field = buildField(3L, "Sân Hoa Lư");
        when(fieldCacheService.getFeaturedFields()).thenReturn(null);
        when(fieldRepository.findTop3ByStatusAndRatingGreaterThanEqualOrderByReviewsCountDescRatingDesc(
                eq("ACTIVE"), eq(new BigDecimal("4.0"))
        )).thenReturn(List.of(field));
        when(subFieldRepository.findActiveFieldTypesByFieldIds(List.of(3L))).thenReturn(List.of());

        List<FieldResponse> res = fieldService.getFeaturedFields();
        assertEquals(1, res.size());
        verify(fieldCacheService).saveFeaturedFields(res);

        when(fieldCacheService.getFeaturedFields()).thenReturn(res);
        assertEquals(res, fieldService.getFeaturedFields());
    }
}