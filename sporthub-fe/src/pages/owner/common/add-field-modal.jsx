import { useMemo, useState } from "react";
import { Building2, Loader2, MapPin, Phone, Send } from "lucide-react";
import Button from "../../../components/ui/button";
import FormInput from "../../../components/ui/form-input";
import Modal from "../../../components/ui/modal";
import SelectOption from "../../../components/ui/select-option";
import { useAuth } from "../../../hooks/use-auth";
import { useFieldWards } from "../../../hooks/use-field-wards";
import { createSupportTicket } from "../../../services/support-api";

const CUSTOM_WARD_VALUE = "__CUSTOM_WARD__";

// ===== HỘP THOẠI GỬI YÊU CẦU MỞ THÊM SÂN THỨ 2+ TỚI QUẢN TRỊ VIÊN =====
export default function AddFieldModal({ isOpen, onClose, onSuccess }) {
  const { user } = useAuth();
  const { wardOptions, isLoading: isLoadingWards } = useFieldWards();

  const [name, setName] = useState("");
  const [phoneDraft, setPhoneDraft] = useState(null);
  const [streetAddress, setStreetAddress] = useState("");
  const [ward, setWard] = useState("");
  const [legacyArea, setLegacyArea] = useState("");
  const [isCustomWardMode, setIsCustomWardMode] = useState(false);
  const [note, setNote] = useState("");

  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const phone = phoneDraft ?? user?.phone ?? "";

  const selectWardOptions = useMemo(() => {
    const items = wardOptions.map((item) => ({
      value: item.ward,
      label: item.legacyArea ? `${item.ward} (${item.legacyArea})` : item.ward,
      searchText: `${item.ward} ${item.legacyArea || ""}`,
    }));

    if (!ward || isLoadingWards) {
      items.unshift({
        value: "",
        label: isLoadingWards ? "Đang tải danh sách Phường/Xã..." : "Chọn Phường/Xã...",
      });
    }

    items.push({
      value: CUSTOM_WARD_VALUE,
      label: "Phường/Xã khác (tự nhập tay)",
      alwaysVisible: true,
    });

    return items;
  }, [wardOptions, isLoadingWards, ward]);

  const dropdownWardValue = isCustomWardMode ? CUSTOM_WARD_VALUE : ward;

  const clearFieldError = (fieldKey) => {
    if (errors[fieldKey]) {
      setErrors((prev) => ({ ...prev, [fieldKey]: "" }));
    }
    if (requestError) setRequestError("");
  };

  const handleSelectWard = (selectedValue) => {
    if (selectedValue === CUSTOM_WARD_VALUE) {
      setIsCustomWardMode(true);
      setWard("");
      clearFieldError("ward");
      return;
    }

    setIsCustomWardMode(false);
    const matched = wardOptions.find((item) => item.ward === selectedValue);
    setWard(selectedValue);
    if (matched?.legacyArea) {
      setLegacyArea(matched.legacyArea);
    }
    clearFieldError("ward");
  };

  const resetForm = () => {
    setName("");
    setPhoneDraft(null);
    setStreetAddress("");
    setWard("");
    setLegacyArea("");
    setIsCustomWardMode(false);
    setNote("");
    setErrors({});
    setRequestError("");
    setIsSubmitting(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanStreet = streetAddress.trim();
    const cleanWard = ward.trim();
    const cleanLegacy = legacyArea.trim();
    const cleanNote = note.trim();

    const nextErrors = {};
    if (cleanName.length < 3 || cleanName.length > 150) {
      nextErrors.name = "Tên sân phải từ 3 đến 150 ký tự.";
    }
    if (!/^0[0-9]{8,10}$/.test(cleanPhone)) {
      nextErrors.phone = "Số điện thoại bắt đầu bằng 0 và gồm 9–11 chữ số.";
    }
    if (!cleanStreet) {
      nextErrors.streetAddress = "Vui lòng nhập số nhà và tên đường.";
    }
    if (!cleanWard) {
      nextErrors.ward = "Vui lòng chọn hoặc nhập Phường/Xã.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const contentText = !cleanNote
      ? "Đề nghị phê duyệt mở thêm sân mới."
      : cleanNote.length < 5
        ? `Ghi chú thêm: ${cleanNote}`
        : cleanNote;

    setErrors({});
    setRequestError("");
    setIsSubmitting(true);

    try {
      await createSupportTicket({
        category: "ADD_FIELD",
        senderName: user?.fullName || "Chủ sân",
        senderPhone: user?.phone || cleanPhone,
        senderEmail: user?.email || null,
        subject: `Yêu cầu mở thêm sân: ${cleanName}`.slice(0, 160),
        content: contentText,
        newField: {
          name: cleanName,
          phone: cleanPhone,
          streetAddress: cleanStreet,
          ward: cleanWard,
          legacyArea: cleanLegacy || null,
        },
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
      description="Điền thông tin sân mới để Quản trị viên xác minh và duyệt cấp sân vào tài khoản của bạn"
      maxWidth="max-w-xl"
      panelClassName="overflow-visible rounded-2xl border border-light-green bg-white shadow-2xl"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-3.5 p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <FormInput
              id="owner-request-field-name"
              label="Tên sân mới"
              required
              icon={Building2}
              disabled={isSubmitting}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError("name");
              }}
              error={errors.name}
              placeholder="Ví dụ: Sân bóng Phú Thọ 2"
            />
          </div>

          <div className="sm:col-span-5">
            <FormInput
              id="owner-request-field-phone"
              label="Hotline đặt sân"
              required
              icon={Phone}
              disabled={isSubmitting}
              value={phone}
              onChange={(e) => {
                setPhoneDraft(e.target.value);
                clearFieldError("phone");
              }}
              error={errors.phone}
              placeholder="0901234567"
            />
          </div>

          <div className="sm:col-span-12">
            <FormInput
              id="owner-request-field-street"
              label="Số nhà và tên đường"
              required
              icon={MapPin}
              disabled={isSubmitting}
              value={streetAddress}
              onChange={(e) => {
                setStreetAddress(e.target.value);
                clearFieldError("streetAddress");
              }}
              error={errors.streetAddress}
              placeholder="Ví dụ: 219 Lý Thường Kiệt"
            />
          </div>

          <div className="sm:col-span-6">
            <label
              htmlFor="owner-request-field-ward"
              className="mb-1.5 block font-body text-xs font-bold text-forest"
            >
              Phường/Xã (TP.HCM) <span className="text-red-500">*</span>
            </label>
            <SelectOption
              id="owner-request-field-ward"
              ariaLabel="Chọn Phường hoặc Xã của sân mới"
              variant="bordered"
              searchable
              searchPlaceholder="Gõ tên phường hoặc quận cũ..."
              options={selectWardOptions}
              value={dropdownWardValue}
              onChange={handleSelectWard}
            />
            {!isCustomWardMode && errors.ward && (
              <p className="mt-1 font-body text-xs font-semibold text-red-600">{errors.ward}</p>
            )}
          </div>

          <div className="sm:col-span-6">
            <FormInput
              id="owner-request-field-legacy"
              label="Quận / Khu vực cũ"
              disabled={isSubmitting}
              value={legacyArea}
              onChange={(e) => setLegacyArea(e.target.value)}
              placeholder="Tự điền theo phường"
            />
          </div>

          {isCustomWardMode && (
            <div className="sm:col-span-12">
              <FormInput
                id="owner-request-field-custom-ward"
                label="Nhập tên Phường/Xã khác"
                required
                disabled={isSubmitting}
                value={ward}
                onChange={(e) => {
                  setWard(e.target.value);
                  clearFieldError("ward");
                }}
                error={errors.ward}
                placeholder="Ví dụ: Phường Linh Trung"
              />
            </div>
          )}

          <div className="sm:col-span-12">
            <FormInput
              id="owner-request-field-note"
              label="Ghi chú thêm cho Quản trị viên"
              rows={3}
              disabled={isSubmitting}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (requestError) setRequestError("");
              }}
              placeholder="Số lượng sân con dự kiến, thời gian khai trương..."
            />
          </div>
        </div>

        {requestError && (
          <p role="alert" className="font-body text-xs font-semibold text-red-600">
            {requestError}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-light-green pt-3.5">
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
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                <span>Đang gửi...</span>
              </>
            ) : (
              <>
                <Send className="size-3.5" aria-hidden="true" />
                <span>Gửi yêu cầu</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}