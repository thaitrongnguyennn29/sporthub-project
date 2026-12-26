package com.sporthub.media.service;

import com.sporthub.media.dto.MediaUploadResponse;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Set;

@Service
public class CloudinaryService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);
    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024; // 5MB
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;

    @Value("${cloudinary.cloud-name:}")
    private String cloudName;

    @Value("${cloudinary.api-key:}")
    private String apiKey;

    @Value("${cloudinary.api-secret:}")
    private String apiSecret;

    public CloudinaryService(UserRepository userRepository, ObjectMapper objectMapper) {
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
        this.restClient = RestClient.create();
    }

    // ===== 1. TẢI ẢNH LÊN CLOUDINARY THEO MỤC ĐÍCH SỬ DỤNG =====
    public MediaUploadResponse uploadImage(Long userId, MultipartFile file, String purpose) {
        validateCloudinaryConfig();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new SecurityException("Tài khoản không còn tồn tại."));
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new SecurityException("Tài khoản của bạn chưa được kích hoạt hoặc đã bị khóa.");
        }

        String folder = resolveFolderByPurpose(purpose, user.getRole());

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn tệp ảnh để tải lên.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("Ảnh tải lên vượt quá giới hạn tối đa 5MB.");
        }

        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        if (!ALLOWED_CONTENT_TYPES.contains(contentType)) {
            throw new IllegalArgumentException("Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WebP.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new IllegalStateException("Không thể đọc nội dung tệp ảnh tải lên.");
        }

        // Kiểm tra thêm chữ ký byte đầu tệp (chặn đổi đuôi tệp độc hại thành .jpg/.png)
        String safeExtension = detectImageExtension(bytes);
        if (safeExtension == null) {
            throw new IllegalArgumentException("Nội dung tệp không phải ảnh JPG, PNG hoặc WebP hợp lệ.");
        }

        return sendToCloudinary(bytes, "sporthub-upload." + safeExtension, folder);
    }

    // ===== 2. ÁNH XẠ MỤC ĐÍCH SANG THƯ MỤC & KIỂM TRA QUYỀN THEO VAI TRÒ =====
    private String resolveFolderByPurpose(String purpose, String userRole) {
        String normalized = purpose == null ? "" : purpose.trim().toUpperCase();
        return switch (normalized) {
            case "FIELD_COVER" -> {
                if (!"FIELD_OWNER".equals(userRole) && !"ADMIN".equals(userRole)) {
                    throw new AccessDeniedException("Chỉ Chủ sân hoặc Quản trị viên mới được tải ảnh bìa sân.");
                }
                yield "sporthub/fields";
            }
            case "AVATAR" -> "sporthub/avatars";
            case "REVIEW" -> "sporthub/reviews";
            default -> throw new IllegalArgumentException(
                    "Mục đích tải ảnh không hợp lệ (chỉ hỗ trợ FIELD_COVER, AVATAR hoặc REVIEW)."
            );
        };
    }

    // ===== 3. GỬI REQUEST MULTIPART CÓ CHỮ KÝ SHA-256 LÊN CLOUDINARY =====
    private MediaUploadResponse sendToCloudinary(byte[] bytes, String filename, String folder) {
        String timestamp = String.valueOf(Instant.now().getEpochSecond());
        String signature = sha256Hex("folder=" + folder + "&timestamp=" + timestamp + apiSecret);

        ByteArrayResource fileResource = new ByteArrayResource(bytes) {
            @Override
            public String getFilename() {
                return filename;
            }
        };

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", fileResource);
        body.add("folder", folder);
        body.add("timestamp", timestamp);
        body.add("api_key", apiKey);
        body.add("signature", signature);

        String uploadUrl = "https://api.cloudinary.com/v1_1/" + cloudName.trim() + "/image/upload";
        try {
            String rawResponse = restClient.post()
                    .uri(uploadUrl)
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(rawResponse);
            return new MediaUploadResponse(
                    root.path("secure_url").asText(),
                    root.path("public_id").asText(),
                    root.path("width").isInt() ? root.path("width").asInt() : null,
                    root.path("height").isInt() ? root.path("height").asInt() : null,
                    root.path("bytes").isNumber() ? root.path("bytes").asLong() : null
            );
        } catch (RestClientResponseException e) {
            log.error("Cloudinary trả lỗi HTTP {}: {}", e.getStatusCode(), e.getResponseBodyAsString());
            throw new IllegalStateException("Không thể tải ảnh lên dịch vụ lưu trữ. Vui lòng kiểm tra cấu hình Cloudinary.");
        } catch (Exception e) {
            log.error("Lỗi kết nối Cloudinary", e);
            throw new IllegalStateException("Không thể tải ảnh lên dịch vụ lưu trữ. Vui lòng thử lại sau.");
        }
    }

    // ===== 4. HÀM PHỤ TRỢ KIỂM TRA CẤU HÌNH, MAGIC BYTES & KÝ SHA-256 =====
    private void validateCloudinaryConfig() {
        if (isUnconfigured(cloudName) || isUnconfigured(apiKey) || isUnconfigured(apiSecret)) {
            throw new IllegalStateException("Chưa cấu hình đầy đủ thông tin Cloudinary trên máy chủ.");
        }
    }

    private boolean isUnconfigured(String value) {
        return value == null || value.isBlank() || value.startsWith("DIEN_");
    }

    private String detectImageExtension(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return "jpg";
        }
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47
                && bytes[4] == 0x0D && bytes[5] == 0x0A && bytes[6] == 0x1A && bytes[7] == 0x0A) {
            return "png";
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return "webp";
        }
        return null;
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception e) {
            throw new IllegalStateException("Không thể tạo chữ ký xác thực tải ảnh.");
        }
    }
}