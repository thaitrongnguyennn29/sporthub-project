import { useState } from "react";
import Modal from "../../../../components/ui/modal";
import OwnerFieldForm from "../../common/owner-field-form";

// ===== HỘP THOẠI XEM & SỬA THÔNG TIN SÂN =====
export default function FieldEditModal({
  isOpen,
  field,
  isSubmitting = false,
  serverError = "",
  onClose,
  onSubmit,
}) {
  const [formSession, setFormSession] = useState(0);

  if (!field) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeDisabled={isSubmitting}
      onAfterClose={() => setFormSession((prev) => prev + 1)}
      labelledBy="owner-field-edit-modal-title"
      title="Sửa thông tin sân"
      description="Cập nhật ảnh bìa, địa chỉ, hotline và liên kết Google Maps của sân."
      maxWidth="max-w-3xl"
      panelClassName="flex max-h-[92vh] flex-col rounded-2xl border border-light-green bg-white shadow-2xl"
    >
      <div className="overflow-y-auto px-6 py-4">
        <OwnerFieldForm
          key={`${field.id}-${formSession}`}
          initialValues={field}
          submitLabel="Lưu thay đổi"
          isSubmitting={isSubmitting}
          serverError={serverError}
          wardDropdownPlacement="top"
          onCancel={onClose}
          onSubmit={onSubmit}
        />
      </div>
    </Modal>
  );
}