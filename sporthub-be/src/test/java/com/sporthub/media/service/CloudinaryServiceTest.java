package com.sporthub.media.service;

import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;
import tools.jackson.databind.ObjectMapper;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

// Bộ unit test cho CloudinaryService (kiểm tra cấu hình, quyền tải ảnh, định dạng/magic bytes thật và chữ ký SHA-256)
@ExtendWith(MockitoExtension.class)
class CloudinaryServiceTest {

    @Mock
    private UserRepository userRepository;

    private CloudinaryService service;

    // Chạy trước mỗi ca test: khởi tạo CloudinaryService với thông số cloud/key/secret giả trong RAM
    @BeforeEach
    void setUp() {
        service = new CloudinaryService(userRepository, new ObjectMapper());
        ReflectionTestUtils.setField(service, "cloudName", "demo-cloud");
        ReflectionTestUtils.setField(service, "apiKey", "demo-key");
        ReflectionTestUtils.setField(service, "apiSecret", "demo-secret");
    }

    // Hàm phụ: tạo nhanh 1 tài khoản User giả theo vai trò và trạng thái
    private User buildUser(String role, String status) {
        User u = new User();
        u.setId(1L);
        u.setRole(role);
        u.setStatus(status);
        return u;
    }

    // Chặn tải ảnh khi server chưa cấu hình API secret thật của Cloudinary (còn giá trị mẫu)
    @Test
    void uploadImage_unconfiguredCloudinary_throwsIllegalState() {
        ReflectionTestUtils.setField(service, "apiSecret", "DIEN_API_SECRET");
        MockMultipartFile file = new MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[]{1, 2, 3});

        assertThrows(IllegalStateException.class, () -> service.uploadImage(1L, file, "AVATAR"));
    }

    // Chặn tải ảnh khi tài khoản không tồn tại hoặc đang bị khóa (LOCKED) -> ném SecurityException (401)
    @Test
    void uploadImage_missingOrLockedUser_throwsSecurityException() {
        MockMultipartFile file = new MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[]{1, 2, 3});

        when(userRepository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(SecurityException.class, () -> service.uploadImage(99L, file, "AVATAR"));

        when(userRepository.findById(2L)).thenReturn(Optional.of(buildUser("PLAYER", "LOCKED")));
        assertThrows(SecurityException.class, () -> service.uploadImage(2L, file, "AVATAR"));
    }

    // Chặn Người chơi tải ảnh bìa sân (403) và chặn mục đích tải ảnh không hợp lệ (400)
    @Test
    void uploadImage_playerUploadingFieldCoverOrInvalidPurpose_rejects() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(buildUser("PLAYER", "ACTIVE")));
        MockMultipartFile file = new MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[]{1, 2, 3});

        assertThrows(AccessDeniedException.class, () -> service.uploadImage(1L, file, "FIELD_COVER"));
        assertThrows(IllegalArgumentException.class, () -> service.uploadImage(1L, file, "UNKNOWN_PURPOSE"));
    }

    // Chặn file rỗng, file quá 5MB, file sai loại (PDF) và file giả mạo đuôi ảnh (nội dung thật là chữ)
    @Test
    void uploadImage_invalidOrFakeImageFile_throwsIllegalArgument() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(buildUser("FIELD_OWNER", "ACTIVE")));

        MockMultipartFile empty = new MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[0]);
        assertThrows(IllegalArgumentException.class, () -> service.uploadImage(1L, empty, "FIELD_COVER"));

        MockMultipartFile tooBig = new MockMultipartFile(
                "file", "big.jpg", "image/jpeg", new byte[5 * 1024 * 1024 + 1]
        );
        assertThrows(IllegalArgumentException.class, () -> service.uploadImage(1L, tooBig, "FIELD_COVER"));

        MockMultipartFile pdf = new MockMultipartFile("file", "doc.pdf", "application/pdf", new byte[]{1, 2, 3});
        assertThrows(IllegalArgumentException.class, () -> service.uploadImage(1L, pdf, "FIELD_COVER"));

        // Giả mạo Content-Type image/jpeg nhưng byte đầu là văn bản thuần
        MockMultipartFile spoofed = new MockMultipartFile(
                "file", "fake.jpg", "image/jpeg", "not-an-image-payload".getBytes()
        );
        assertThrows(IllegalArgumentException.class, () -> service.uploadImage(1L, spoofed, "FIELD_COVER"));
    }

    // Nhận diện đúng định dạng ảnh thật qua các byte đầu file (JPG, PNG, WEBP) và trả null nếu không phải ảnh
    @Test
    void detectImageExtension_recognizesJpgPngWebpAndRejectsUnknown() {
        byte[] jpg = new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x00};
        byte[] png = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
        byte[] webp = new byte[]{'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P'};

        assertEquals("jpg", ReflectionTestUtils.invokeMethod(service, "detectImageExtension", (Object) jpg));
        assertEquals("png", ReflectionTestUtils.invokeMethod(service, "detectImageExtension", (Object) png));
        assertEquals("webp", ReflectionTestUtils.invokeMethod(service, "detectImageExtension", (Object) webp));
        assertNull(ReflectionTestUtils.invokeMethod(service, "detectImageExtension", (Object) new byte[]{1, 2}));
    }

    // Kiểm tra hàm băm chữ ký SHA-256 luôn trả về chuỗi hex dài đúng 64 ký tự và ổn định cùng đầu vào
    @Test
    void sha256Hex_generatesStandard64CharHexDigest() {
        String digest = ReflectionTestUtils.invokeMethod(service, "sha256Hex", "sporthub");
        assertEquals(64, digest.length());
        assertEquals(digest, ReflectionTestUtils.invokeMethod(service, "sha256Hex", "sporthub"));
    }
}