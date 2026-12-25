import { CheckCircle2, Lock, Unlock, XCircle } from "lucide-react";
import ConfirmModal from "../../../../components/ui/confirm-modal";

// ===== 1. CẤU HÌNH NỘI DUNG THEO TỪNG HÀNH ĐỘNG =====
function getActionConfig(user, targetStatus) {
  if (targetStatus === "REJECT") {
    return {
      title: "Từ chối hồ sơ đăng ký Chủ sân",
      description:
        "Hồ sơ chờ duyệt này sẽ bị xóa khỏi hệ thống để giải phóng số điện thoại và email đã đăng ký.",
      confirmLabel: "Xác nhận từ chối",
      confirmVariant: "danger",
      tone: "danger",
      icon: XCircle,
    };
  }

  if (targetStatus === "ACTIVE" && user?.status === "PENDING_APPROVAL") {
    return {
      title: "Phê duyệt tài khoản chủ sân",
      description:
        "Sau khi duyệt, tài khoản này có thể đăng nhập và sử dụng các tính năng dành cho Chủ sân bóng.",
      confirmLabel: "Xác nhận phê duyệt",
      confirmVariant: "primary",
      tone: "primary",
      icon: CheckCircle2,
    };
  }

  if (targetStatus === "LOCKED") {
    return {
      title: "Khóa tài khoản người dùng",
      description:
        "Tài khoản bị khóa sẽ không thể đăng nhập và các phiên làm việc đang mở sẽ bị từ chối khi gọi API.",
      confirmLabel: "Xác nhận khóa",
      confirmVariant: "danger",
      tone: "danger",
      icon: Lock,
    };
  }

  return {
    title: "Mở khóa tài khoản",
    description:
      "Tài khoản sẽ được khôi phục về trạng thái Đang hoạt động và có thể đăng nhập lại bình thường.",
    confirmLabel: "Xác nhận mở khóa",
    confirmVariant: "primary",
    tone: "primary",
    icon: Unlock,
  };
}

// ===== 2. MODAL XÁC NHẬN ĐỔI TRẠNG THÁI / TỪ CHỐI TÀI KHOẢN =====
export default function UserStatusModal({
  isOpen = false,
  actionState,
  isSubmitting,
  error,
  onClose,
  onAfterClose,
  onConfirm,
}) {
  const user = actionState?.user;
  const config = getActionConfig(user, actionState?.targetStatus);

  return (
    <ConfirmModal
      isOpen={isOpen}
      labelledBy="admin-user-status-modal-title"
      title={config.title}
      description={config.description}
      icon={config.icon}
      tone={config.tone}
      confirmLabel={config.confirmLabel}
      confirmVariant={config.confirmVariant}
      isSubmitting={isSubmitting}
      error={error}
      onClose={onClose}
      onAfterClose={onAfterClose}
      onConfirm={onConfirm}
    >
      {user && (
        <div className="rounded-xl border border-light-green bg-page p-3.5 font-body text-xs">
          <p className="font-bold text-forest">{user.fullName}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-ink-muted">
            <span>@{user.username}</span>
            <span aria-hidden="true" className="size-1 rounded-full bg-emerald/50" />
            <span className="tabular-nums">{user.phone}</span>
          </div>
        </div>
      )}
    </ConfirmModal>
  );
}