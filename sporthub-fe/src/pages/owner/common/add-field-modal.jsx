import { useState } from "react";
import { Building2, Loader2, PhoneCall, Send } from "lucide-react";
import Button from "../../../components/ui/button";
import FormInput from "../../../components/ui/form-input";
import Modal from "../../../components/ui/modal";
import { useAuth } from "../../../hooks/use-auth";
import { createSupportTicket } from "../../../services/support-api";

// ===== HỘP THOẠI GỬI YÊU CẦU MỞ THÊM SÂN THỨ 2+ TỚI QUẢN TRỊ VIÊN =====
export default function AddFieldModal({ isOpen, onClose, onSuccess }) {
  const { user } = useAuth();
  const [newFieldName, setNewFieldName] = useState("");
  const [requestDetails, setRequestDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requestError, setRequestError] = useState("");

  const resetForm = () => {
    setNewFieldName("");
    setRequestDetails("");
    setRequestError("");
    setIsSubmitting(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = newFieldName.trim();
    const cleanDetails = requestDetails.trim();
    if (cleanName.length < 3) {
      setRequestError("Vui lòng nhập tên sân dự kiến (tối thiểu 3 ký tự).");
      return;
    }
    if (cleanDetails.length < 5) {
      setRequestError("Vui lòng nhập địa chỉ và thông tin sơ bộ của sân.");
      return;
    }

    setRequestError("");
    setIsSubmitting(true);

    try {
      await createSupportTicket({
        category: "ADD_FIELD",
        senderName: user?.fullName || "Chủ sân",
        senderPhone: user?.phone || "",
        senderEmail: user?.email || null,
        subject: `Yêu cầu mở thêm sân: ${cleanName}`,
        content: `Tên sân dự kiến: ${cleanName}\nChi tiết: ${cleanDetails}`,
      });
      onClose();
      onSuccess?.("Đã gửi yêu cầu mở thêm sân tới Quản trị viên.");
    } catch (err) {
      setRequestError(err.message || "Không thể gửi yêu cầu mở thêm sân.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onAfterClose={resetForm}
      closeDisabled={isSubmitting}
      labelledBy="request-field-modal-title"
      title="Yêu cầu mở thêm sân"
      description="Quản trị viên sẽ xác minh và cấp khung sân mới vào tài khoản của bạn"
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <FormInput
          id="owner-request-field-name"
          label="Tên sân dự kiến"
          required
          icon={Building2}
          disabled={isSubmitting}
          value={newFieldName}
          onChange={(e) => {
            setNewFieldName(e.target.value);
            if (requestError) setRequestError("");
          }}
          placeholder="Ví dụ: Sân bóng Phú Thọ - Chi nhánh 2"
        />

        <FormInput
          id="owner-request-field-details"
          label="Địa chỉ & quy mô sân"
          rows={3}
          required
          disabled={isSubmitting}
          value={requestDetails}
          onChange={(e) => {
            setRequestDetails(e.target.value);
            if (requestError) setRequestError("");
          }}
          placeholder="Số nhà, tên đường, phường/xã và số lượng sân con dự kiến..."
        />

        <div className="flex items-center gap-2 rounded-xl border border-light-green bg-page px-3 py-2 font-body text-xs font-medium text-ink-muted">
          <PhoneCall className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
          <span>Hỗ trợ nhanh đối tác: 028 3896 8641</span>
        </div>

        {requestError && (
          <p role="alert" className="font-body text-xs font-semibold text-red-600">
            {requestError}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Hủy
          </Button>
          <Button type="submit" size="sm" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Đang gửi...</span>
              </>
            ) : (
              <>
                <Send className="size-3.5" />
                <span>Gửi yêu cầu</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}