import { AlertTriangle, Eye, EyeOff, Loader2 } from "lucide-react";
import Button from "../../../../components/ui/button";
import Modal from "../../../../components/ui/modal";

// ===== MODAL XÁC NHẬN ẨN / MỞ LẠI CỤM SÂN (KÈM XÓA CACHE REDIS) =====
export default function FieldActiveModal({
  actionState,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}) {
  const isOpen = Boolean(actionState);
  const field = actionState?.field;
  const nextActive = actionState?.nextActive;
  const isHiding = nextActive === false;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      labelledBy="admin-field-active-modal-title"
      maxWidth="max-w-md"
    >
      {field && (
        <div className="p-6">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl border ${
                isHiding
                  ? "border-red-200 bg-red-50 text-red-600"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {isHiding ? (
                <EyeOff className="size-5" aria-hidden="true" />
              ) : (
                <Eye className="size-5" aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0">
              <h2
                id="admin-field-active-modal-title"
                className="font-heading text-xl font-bold uppercase tracking-wide text-forest"
              >
                {isHiding ? "Ẩn cụm sân khỏi trang công khai" : "Mở hiển thị lại cụm sân"}
              </h2>
              <p className="mt-1 font-body text-sm leading-relaxed text-ink-muted">
                {isHiding
                  ? "Cụm sân sẽ biến mất khỏi trang chủ, kết quả tìm kiếm, bộ lọc phường và không thể đặt mới. Cache Redis sẽ được làm mới ngay."
                  : "Cụm sân sẽ hiển thị công khai trở lại để người chơi tìm kiếm và đặt sân. Cache Redis sẽ được làm mới ngay."}
              </p>
            </div>
          </div>

          {/* Tóm tắt cụm sân bị tác động */}
          <div className="mt-4 rounded-xl border border-light-green bg-page p-3.5 font-body text-xs">
            <p className="font-bold text-forest">{field.name}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-ink-muted">
              <span>{field.ward}</span>
              <span aria-hidden="true" className="size-1 rounded-full bg-emerald/50" />
              <span>Chủ sân: {field.ownerName}</span>
            </div>
          </div>

          {error && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 font-body text-xs text-red-700">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-5 flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="xs"
              disabled={isSubmitting}
              onClick={onClose}
              className="h-9 px-4"
            >
              Hủy
            </Button>

            <Button
              variant={isHiding ? "danger" : "primary"}
              size="xs"
              disabled={isSubmitting}
              onClick={onConfirm}
              className="h-9 px-4"
            >
              {isSubmitting && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
              <span>
                {isSubmitting
                  ? "Đang xử lý..."
                  : isHiding
                    ? "Xác nhận ẩn sân"
                    : "Xác nhận mở lại"}
              </span>
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}