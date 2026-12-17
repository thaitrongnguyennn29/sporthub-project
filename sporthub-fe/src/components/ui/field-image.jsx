import { useState } from "react";
import defaultFieldImage from "../../assets/field-fallback.jpg";

// ===== ẢNH CỤM SÂN DÙNG CHUNG (CHỐNG LỖI 403 GOOGLE + ẢNH MẶC ĐỊNH KHI LỖI) =====
export default function FieldImage({
  src,
  alt = "",
  className = "",
  loading,
}) {
  // Lưu chính URL bị lỗi -> đổi sang sân khác có src mới sẽ tự tải lại
  const [failedSrc, setFailedSrc] = useState(null);

  const isBroken = !src || failedSrc === src;

  if (isBroken) {
    return (
      <div className={`@container relative overflow-hidden bg-forest ${className}`}>
        {/* 1. Ảnh nền sân cỏ làm mờ và dịu sáng (scale-105 tránh hở viền mờ) */}
        <img
          src={defaultFieldImage}
          alt={alt || "Ảnh sân đang được cập nhật"}
          loading={loading}
          className="h-full w-full scale-105 object-cover object-center blur-[2px] brightness-75"
        />

        {/* 2. Nhãn trắng tương phản cao phủ giữa ảnh (tự ẩn ở thumbnail nhỏ < 220px) */}
        <div className="pointer-events-none absolute inset-0 hidden @[220px]:flex items-center justify-center bg-dark-emerald/35 px-4">
          <span className="rounded-full bg-dark-emerald/75 px-3.5 py-1.5 font-body text-xs font-semibold text-white">
            Ảnh sân đang cập nhật ...
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}