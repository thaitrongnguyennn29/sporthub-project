import { AlertTriangle, CheckCircle2, Loader2, Lock, Unlock } from "lucide-react";
import Button from "../../../../components/ui/button";
import Modal from "../../../../components/ui/modal";

// ===== 1. CẤU HÌNH NỘI DUNG THEO TỪNG HÀNH ĐỘNG =====
function getActionConfig(user, targetStatus) {
  if (!user) return null;

  if (targetStatus === "ACTIVE" && user.status === "PENDING_APPROVAL") {
    return {
      title: "Phê duyệt tài khoản chủ sân",
      description:
        "Sau khi duyệt, tài khoản này có thể đăng nhập và sử dụng các tính năng dành cho Chủ sân bóng.",
      confirmLabel: "Xác nhận phê duyệt",
      confirmVariant: "primary",
      icon: CheckCircle2,
      iconClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }

  if (targetStatus === "LOCKED") {
    return {
      title: "Khóa tài khoản người dùng",
      description:
        "Tài khoản bị khóa sẽ không thể đăng nhập và các phiên làm việc đang mở sẽ bị từ chối khi gọi API.",
      confirmLabel: "Xác nhận khóa",
      confirmVariant: "danger",
      icon: Lock,
      iconClass: "bg-red-50 text-red-600 border-red-200",
    };
  }

  return {
    title: "Mở khóa tài khoản",
    description:
      "Tài khoản sẽ được khôi phục về trạng thái Đang hoạt động và có thể đăng nhập lại bình thường.",
    confirmLabel: "Xác nhận mở khóa",
    confirmVariant: "primary",
    icon: Unlock,
    iconClass: "bg-pale-green text-emerald border-light-green",
  };
}

// ===== 2. MODAL XÁC NHẬN ĐỔI TRẠNG THÁI TÀI KHOẢN =====
export default function UserStatusModal({
  actionState,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}) {
  const isOpen = Boolean(actionState);
  const user = actionState?.user;
  const targetStatus = actionState?.targetStatus;
  const config = getActionConfig(user, targetStatus);
  const Icon = config?.icon || CheckCircle2;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      labelledBy="admin-user-status-modal-title"
      maxWidth="max-w-md"
    >
      {config && user && (
        <div className="p-6">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl border ${config.iconClass}`}
            >
              <Icon className="size-5" aria-hidden="true" />
            </div>

            <div className="min-w-0">
              <h2
                id="admin-user-status-modal-title"
                className="font-heading text-xl font-bold uppercase tracking-wide text-forest"
              >
                {config.title}
              </h2>
              <p className="mt-1 font-body text-sm leading-relaxed text-ink-muted">
                {config.description}
              </p>
            </div>
          </div>

          {/* Tóm tắt đối tượng bị tác động */}
          <div className="mt-4 rounded-xl border border-light-green bg-page p-3.5 font-body text-xs">
            <p className="font-bold text-forest">{user.fullName}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-ink-muted">
              <span>@{user.username}</span>
              <span aria-hidden="true" className="size-1 rounded-full bg-emerald/50" />
              <span className="tabular-nums">{user.phone}</span>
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
              variant={config.confirmVariant}
              size="xs"
              disabled={isSubmitting}
              onClick={onConfirm}
              className="h-9 px-4"
            >
              {isSubmitting && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
              <span>{isSubmitting ? "Đang xử lý..." : config.confirmLabel}</span>
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}