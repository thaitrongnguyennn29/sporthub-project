package com.sporthub.media.dto.response;

// DTO trả về sau khi tải ảnh lên Cloudinary thành công
public record MediaUploadResponse(
        String url,
        String publicId,
        Integer width,
        Integer height,
        Long bytes
) {}