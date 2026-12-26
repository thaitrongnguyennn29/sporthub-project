import {
  CheckCircle2,
  Clock,
  ExternalLink,
  EyeOff,
  Loader2,
  Map,
  MapPin,
  Pencil,
  Phone,
  Send,
  Star,
} from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import FieldImage from "../../../../components/ui/field-image";
import { buildFieldPath } from "../../../../utils/text-utils";

// ===== 1. CẤU HÌNH NHÃN & MÀU 3 TRẠNG THÁI SÂN =====
const STATUS_CONFIG = {
  ACTIVE: { label: "Đang hiển thị", tone: "success" },
  PENDING_APPROVAL: { label: "Chờ duyệt", tone: "warning" },
  HIDDEN: { label: "Đang ẩn", tone: "danger" },
};

const INLINE_LINK_CLASS =
  "inline-flex items-center gap-1 text-emerald transition-colors hover:text-forest hover:underline underline-offset-2";

// ===== 2. THẺ TÓM TẮT SÂN GỌN 1 TẦNG Ở ĐẦU TRANG QUẢN LÝ SÂN =====
export default function FieldSummaryCard({
  field,
  onOpenEdit,
  onRequestApproval,
  isRequestingApproval = false,
  hasRequestedApproval = false,
  approvalError = "",
}) {
  if (!field) return null;

  const statusMeta = STATUS_CONFIG[field.status] || STATUS_CONFIG.PENDING_APPROVAL;
  const fullAddress = [field.streetAddress, field.ward, field.legacyArea, field.city]
    .filter(Boolean)
    .join(", ");
  const needsSetup = field.activeSubFields === 0 || field.activePricingRules === 0;

  return (
    <section
      aria-label="Tóm tắt thông tin sân"
      className="overflow-hidden rounded-2xl border border-light-green bg-white shadow-[0_2px_8px_rgba(24,56,45,0.04)]"
    >
      {/* ===== TẦNG CHÍNH: ẢNH BÌA NHỎ + 3 DÒNG THÔNG TIN + NÚT SỬA ===== */}
      <div className="flex flex-col gap-3.5 p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-3.5">
        <div className="aspect-16/10 w-full shrink-0 overflow-hidden rounded-xl border border-light-green/80 bg-pale-green sm:w-36">
          <FieldImage
            src={field.coverImage}
            alt={field.name}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 flex-1 space-y-1.5">
              {/* Dòng 1: Tên sân + Trạng thái */}
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-heading text-xl font-bold uppercase tracking-wide text-forest leading-tight">
                  {field.name}
                </h2>
                <Badge tone={statusMeta.tone} dot>
                  {statusMeta.label}
                </Badge>
              </div>

              {/* Dòng 2: Địa chỉ */}
              <p className="flex items-center gap-1.5 font-body text-sm text-ink-muted leading-snug">
                <MapPin className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                <span className="truncate" title={fullAddress}>
                  {fullAddress}
                </span>
              </p>

              {/* Dòng 3: Hotline, đánh giá & liên kết nhanh */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-xs font-semibold text-forest">
                <a
                  href={`tel:${field.phone}`}
                  className="inline-flex items-center gap-1.5 tabular-nums transition-colors hover:text-emerald"
                >
                  <Phone className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                  <span>{field.phone}</span>
                </a>

                {field.rating != null && (
                  <>
                    <span aria-hidden="true" className="size-1 rounded-full bg-emerald/40" />
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="size-3.5 shrink-0 fill-gold text-gold" aria-hidden="true" />
                      <span>{field.rating}</span>
                      <span className="font-normal text-ink-muted">
                        ({field.reviewsCount ?? 0} đánh giá)
                      </span>
                    </span>
                  </>
                )}

                {field.googleMapsUrl && (
                  <>
                    <span aria-hidden="true" className="size-1 rounded-full bg-emerald/40" />
                    <a
                      href={field.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={INLINE_LINK_CLASS}
                    >
                      <Map className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>Google Maps</span>
                    </a>
                  </>
                )}

                {field.status === "ACTIVE" && (
                  <>
                    <span aria-hidden="true" className="size-1 rounded-full bg-emerald/40" />
                    <Link
                      to={buildFieldPath(field)}
                      target="_blank"
                      rel="noreferrer"
                      className={INLINE_LINK_CLASS}
                    >
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>Trang công khai</span>
                    </Link>
                  </>
                )}
              </div>
            </div>

            <Button size="sm" onClick={onOpenEdit} className="w-full shrink-0 sm:w-auto md:self-center">
              <Pencil className="size-4" aria-hidden="true" />
              <span>Sửa thông tin sân</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ===== DẢI CẢNH BÁO TRẠNG THÁI (CHỈ HIỆN KHI CẦN CHÚ Ý) ===== */}
      {field.status === "PENDING_APPROVAL" && (
        <div className="border-t border-amber-200 bg-amber-50/90 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2 font-body text-xs font-medium text-amber-900">
              <Clock className="size-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>
                {needsSetup
                  ? "Sân đang chờ duyệt. Hãy hoàn tất tối thiểu 1 sân con đang mở và 1 khung giá để gửi duyệt hiển thị."
                  : hasRequestedApproval
                    ? "Đã gửi yêu cầu duyệt hiển thị tới Quản trị viên SPORTHUB. Sân sẽ mở đặt công khai ngay sau khi được duyệt."
                    : "Sân đã đủ sân con và bảng giá. Bấm gửi duyệt để Quản trị viên kiểm tra và mở hiển thị công khai."}
              </span>
            </div>

            {!needsSetup &&
              (hasRequestedApproval ? (
                <Badge tone="success" size="sm" className="ml-auto shrink-0">
                  Đã gửi duyệt
                </Badge>
              ) : (
                onRequestApproval && (
                  <Button
                    size="xs"
                    variant="primary"
                    disabled={isRequestingApproval}
                    onClick={onRequestApproval}
                    className="ml-auto shrink-0"
                  >
                    {isRequestingApproval ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        <span>Đang gửi...</span>
                      </>
                    ) : (
                      <>
                        <Send className="size-3.5" aria-hidden="true" />
                        <span>Gửi duyệt hiển thị</span>
                      </>
                    )}
                  </Button>
                )
              ))}
          </div>

          {approvalError && (
            <p role="alert" className="mt-1.5 font-body text-xs font-semibold text-red-600">
              {approvalError}
            </p>
          )}
        </div>
      )}

      {field.status === "HIDDEN" && (
        <div className="flex items-center gap-2 border-t border-red-200 bg-red-50/90 px-4 py-2 font-body text-xs font-medium text-red-800 sm:px-5">
          <EyeOff className="size-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>
            Sân đang tạm ẩn trên trang tìm kiếm. Bạn vẫn có thể cập nhật thông tin và liên hệ Quản
            trị viên để mở lại.
          </span>
        </div>
      )}

      {field.status === "ACTIVE" && needsSetup && (
        <div className="flex items-center gap-2 border-t border-emerald/20 bg-pale-green/60 px-4 py-2 font-body text-xs font-medium text-forest sm:px-5">
          <CheckCircle2 className="size-4 shrink-0 text-emerald" aria-hidden="true" />
          <span>
            Lưu ý: sân cần có sân con đang mở và khung giá đang bật để người chơi có thể chọn ca đặt
            lịch.
          </span>
        </div>
      )}
    </section>
  );
}