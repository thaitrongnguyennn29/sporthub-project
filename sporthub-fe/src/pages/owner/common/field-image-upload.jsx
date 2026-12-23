import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import Button from "../../../components/ui/button";
import FieldImage from "../../../components/ui/field-image";
import { uploadMediaImage } from "../../../services/media-api";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// ===== KHỐI TẢI & XEM TRƯỚC ẢNH BÌA SÂN BÓNG (16:9, TỐI ĐA 5MB) =====
export default function FieldImageUpload({
  value = "",
  fieldName = "",
  disabled = false,
  onChange,
  onUploadingChange,
}) {
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const setUploadingState = (next) => {
    setIsUploading(next);
    onUploadingChange?.(next);
  };

  const handleSelectImageFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError("");
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setUploadError("Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError("Ảnh tải lên không được vượt quá 5MB.");
      return;
    }

    setUploadingState(true);
    try {
      const uploaded = await uploadMediaImage(file, "FIELD_COVER");
      if (!uploaded?.url) {
        throw new Error("Không nhận được đường dẫn ảnh từ máy chủ.");
      }
      onChange?.(uploaded.url);
    } catch (err) {
      setUploadError(err.message || "Tải ảnh lên thất bại, vui lòng thử lại.");
    } finally {
      setUploadingState(false);
    }
  };

  const handleRemoveImage = () => {
    setUploadError("");
    onChange?.("");
  };

  const isBusy = disabled || isUploading;

  return (
    <div>
      <div className="flex flex-col gap-5 rounded-2xl border border-light-green bg-page/55 p-3.5 sm:flex-row sm:items-center">
        <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl border border-light-green/80 bg-pale-green sm:h-36 sm:w-64">
          {value ? (
            <FieldImage
              src={value}
              alt={fieldName || "Ảnh bìa sân bóng"}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-1 text-center text-ink-muted">
              <ImagePlus className="size-5 text-emerald" aria-hidden="true" />
              <span className="font-body text-[11px] font-semibold text-forest">
                Chưa có ảnh bìa
              </span>
            </div>
          )}

          {isUploading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-dark-emerald/70 text-white backdrop-blur-xs">
              <Loader2 className="size-5 animate-spin text-champagne" aria-hidden="true" />
              <span className="font-body text-[11px] font-semibold">Đang tải...</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <p className="font-body text-sm font-bold text-forest">
              Ảnh bìa sân{" "}
              <span className="font-medium text-ink-muted">(tối đa 5MB)</span>
            </p>
            <p className="mt-0.5 font-body text-xs text-ink-muted">
              Hỗ trợ JPG, PNG, WebP — tự động tải lên khi chọn tệp.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleSelectImageFile}
            className="sr-only"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="xs"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="size-3.5" aria-hidden="true" />
              <span>{value ? "Đổi ảnh khác" : "Chọn ảnh từ máy"}</span>
            </Button>

            {value && (
              <Button
                variant="dangerOutline"
                size="xs"
                disabled={isBusy}
                onClick={handleRemoveImage}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>Gỡ ảnh</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {uploadError && (
        <p className="mt-1.5 font-body text-xs font-semibold text-red-600">{uploadError}</p>
      )}
    </div>
  );
}