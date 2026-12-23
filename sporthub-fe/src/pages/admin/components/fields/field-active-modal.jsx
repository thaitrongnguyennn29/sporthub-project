import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import ConfirmModal from "../../../../components/ui/confirm-modal";

// ===== 1. CẤU HÌNH NỘI DUNG THEO TỪNG HÀNH ĐỘNG =====
function getModalCopy(field, nextStatus) {
  if (nextStatus === "HIDDEN") {
    return {
      title: "Ẩn cụm sân khỏi trang công khai",
      description:
        "Cụm sân sẽ biến mất khỏi trang chủ, kết quả tìm kiếm, bộ lọc phường và không thể đặt mới. Cache Redis sẽ được làm mới ngay.",
      confirmLabel: "Xác nhận ẩn sân",
      confirmVariant: "danger",
      tone: "danger",
      icon: EyeOff,
    };
  }
  if (field?.status === "PENDING_APPROVAL") {
    return {
      title: "Duyệt hiển thị cụm sân mới",
      description:
        "Cụm sân sẽ được phê duyệt và hiển thị công khai trên SPORTHUB để người chơi tìm kiếm và đặt sân. Cache Redis sẽ được làm mới ngay.",
      confirmLabel: "Xác nhận duyệt",
      confirmVariant: "primary",
      tone: "primary",
      icon: CheckCircle2,
    };
  }
  return {
    title: "Mở hiển thị lại cụm sân",
    description:
      "Cụm sân sẽ hiển thị công khai trở lại để người chơi tìm kiếm và đặt sân. Cache Redis sẽ được làm mới ngay.",
    confirmLabel: "Xác nhận mở lại",
    confirmVariant: "primary",
    tone: "warning",
    icon: Eye,
  };
}

// ===== 2. MODAL XÁC NHẬN DUYỆT / ẨN / MỞ LẠI CỤM SÂN (KÈM XÓA CACHE REDIS) =====
export default function FieldActiveModal({
  actionState,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}) {
  const field = actionState?.field;
  const copy = getModalCopy(field, actionState?.nextStatus);

  return (
    <ConfirmModal
      isOpen={Boolean(actionState)}
      labelledBy="admin-field-active-modal-title"
      title={copy.title}
      description={copy.description}
      icon={copy.icon}
      tone={copy.tone}
      confirmLabel={copy.confirmLabel}
      confirmVariant={copy.confirmVariant}
      isSubmitting={isSubmitting}
      error={error}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      {field && (
        <div className="rounded-xl border border-light-green bg-page p-3.5 font-body text-xs">
          <p className="font-bold text-forest">{field.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-ink-muted">
            <span>{field.ward}</span>
            <span aria-hidden="true" className="size-1 rounded-full bg-emerald/50" />
            <span>Chủ sân: {field.ownerName}</span>
          </div>
        </div>
      )}
    </ConfirmModal>
  );
}