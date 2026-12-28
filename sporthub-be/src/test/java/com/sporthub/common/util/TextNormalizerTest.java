package com.sporthub.common.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

// Bộ unit test cho TextNormalizer (chuẩn hóa chuỗi tìm kiếm tiếng Việt không dấu và tách số quận/phường)
class TextNormalizerTest {

    // ===== 1. KIỂM TRA CHUẨN HÓA TIẾNG VIỆT & KÝ TỰ ĐẶC BIỆT =====
    // Đầu vào null -> trả về chuỗi rỗng "" an toàn
    @Test
    void normalize_nullInput_returnsEmptyString() {
        assertEquals("", TextNormalizer.normalize(null));
    }

    // Chuỗi tiếng Việt có dấu và khoảng trắng thừa -> đổi thành chữ thường không dấu, gọn 1 khoảng trắng
    @Test
    void normalize_vietnameseWithAccentsAndExtraSpaces_returnsLowercaseUnaccented() {
        assertEquals(
                "san bong da thu duc",
                TextNormalizer.normalize("   Sân   Bóng Đá   Thủ Đức  ")
        );
    }

    // Gõ dính số quận/phường ("Quận1", "Phường12") -> tự chèn dấu cách trước chữ số ("quan 1", "phuong 12")
    @Test
    void normalize_gluedDistrictAndWardNumber_insertsSpaceBeforeNumber() {
        assertEquals("quan 1", TextNormalizer.normalize("Quận1"));
        assertEquals("phuong 12", TextNormalizer.normalize("Phường12"));
    }

    // Chuỗi đã chuẩn hóa sẵn -> giữ nguyên không thay đổi
    @Test
    void normalize_alreadyNormalizedText_keepsUnchanged() {
        assertEquals("tan binh quan 10", TextNormalizer.normalize("tan binh quan 10"));
    }
}