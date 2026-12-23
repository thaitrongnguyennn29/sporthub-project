import { useState } from "react";
import { Layers, Loader2 } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import FormInput from "../../../../components/ui/form-input";
import Modal from "../../../../components/ui/modal";

// ===== 1. THÂN FORM THÊM SÂN CON MỚI =====
function SubFieldFormBody({
  defaultFieldType,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}) {
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 50) {
      setNameError("Tên sân con phải từ 2 đến 50 ký tự.");
      return;
    }

    onSubmit({
      name: trimmedName,
      fieldType: defaultFieldType,
      status: "ACTIVE",
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
      <FormInput
        id="owner-sub-field-name"
        label="Tên sân con"
        required
        icon={Layers}
        placeholder={`Ví dụ: ${defaultFieldType}A, ${defaultFieldType}B...`}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (nameError) setNameError("");
        }}
        error={nameError}
      />

      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 font-body text-xs font-semibold text-red-700"
        >
          {serverError}
        </div>
      )}

      <div className="flex items-center justify-end gap-2.5 border-t border-light-green pt-4">
        <Button variant="secondary" size="sm" disabled={isSubmitting} onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Đang lưu...</span>
            </>
          ) : (
            "Thêm sân con"
          )}
        </Button>
      </div>
    </form>
  );
}

// ===== 2. HỘP THOẠI THÊM SÂN CON MỚI =====
export default function SubFieldModal({
  isOpen,
  defaultFieldType = "Sân 5",
  isSubmitting = false,
  serverError = "",
  onClose,
  onSubmit,
}) {
  const [formSession, setFormSession] = useState(0);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeDisabled={isSubmitting}
      onAfterClose={() => setFormSession((prev) => prev + 1)}
      labelledBy="owner-sub-field-modal-title"
      title="Thêm sân con mới"
      headerExtra={
        <Badge tone="forest" size="sm">
          {defaultFieldType}
        </Badge>
      }
      description={`Khai báo sân con mới thuộc nhóm ${defaultFieldType} để mở đặt lịch.`}
      maxWidth="max-w-md"
    >
      <SubFieldFormBody
        key={`${defaultFieldType}-${formSession}`}
        defaultFieldType={defaultFieldType}
        isSubmitting={isSubmitting}
        serverError={serverError}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    </Modal>
  );
}