import { AlertTriangle, Loader2 } from "lucide-react";
import Button from "./button";
import Modal from "./modal";

const TONE_ICON_CLASS = {
  danger: "border-red-200 bg-red-50 text-red-600",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  primary: "border-light-green bg-pale-green text-emerald",
};

// ===== HỘP THOẠI XÁC NHẬN HÀNH ĐỘNG DÙNG CHUNG (XÓA, HỦY, DUYỆT, KHÓA) =====
export default function ConfirmModal({
  isOpen,
  title,
  description = "",
  icon: Icon = AlertTriangle,
  tone = "danger",
  confirmLabel = "Xác nhận",
  cancelLabel = "Hủy",
  confirmVariant,
  isSubmitting = false,
  error = "",
  labelledBy = "confirm-modal-title",
  onClose,
  onAfterClose,
  onConfirm,
  children = null,
}) {
  const resolvedVariant = confirmVariant || (tone === "danger" ? "danger" : "primary");
  const iconWrapClass = TONE_ICON_CLASS[tone] || TONE_ICON_CLASS.danger;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onAfterClose={onAfterClose}
      closeDisabled={isSubmitting}
      labelledBy={labelledBy}
      maxWidth="max-w-md"
    >
      <div className="p-6">
        <div className="flex items-start gap-3.5">
          <div
            className={`flex size-11 shrink-0 items-center justify-center rounded-xl border ${iconWrapClass}`}
          >
            <Icon className="size-5" aria-hidden="true" />
          </div>

          <div className="min-w-0">
            <h2
              id={labelledBy}
              className="font-heading text-xl font-bold uppercase tracking-wide text-forest"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1 font-body text-sm leading-relaxed text-ink-muted">
                {description}
              </p>
            )}
          </div>
        </div>

        {children && <div className="mt-4">{children}</div>}

        {error && (
          <div
            role="alert"
            className="mt-3.5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 font-body text-xs font-semibold text-red-700"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <Button variant="secondary" size="sm" disabled={isSubmitting} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button variant={resolvedVariant} size="sm" disabled={isSubmitting} onClick={onConfirm}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            <span>{isSubmitting ? "Đang xử lý..." : confirmLabel}</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}