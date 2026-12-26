import { useMemo, useState } from "react";
import { Building2, ExternalLink, Loader2, MapPin, Phone } from "lucide-react";
import Button from "../../../components/ui/button";
import FormInput from "../../../components/ui/form-input";
import FieldImageUpload from "./field-image-upload";
import SelectOption from "../../../components/ui/select-option";
import { useFieldWards } from "../../../hooks/use-field-wards";

const CUSTOM_WARD_VALUE = "__CUSTOM_WARD__";

// ===== 1. KIỂM TRA HỢP LỆ FORM THÔNG TIN SÂN =====
function validateForm(values) {
  const errors = {};
  const name = values.name.trim();
  const streetAddress = values.streetAddress.trim();
  const ward = values.ward.trim();
  const phone = values.phone.trim();
  const googleMapsUrl = values.googleMapsUrl.trim();

  if (name.length < 3 || name.length > 150) {
    errors.name = "Tên sân phải từ 3 đến 150 ký tự.";
  }
  if (!streetAddress) {
    errors.streetAddress = "Vui lòng nhập số nhà và tên đường.";
  }
  if (!ward) {
    errors.ward = "Vui lòng chọn hoặc nhập Phường/Xã.";
  }
  if (!/^0[0-9]{8,10}$/.test(phone)) {
    errors.phone = "Số điện thoại phải bắt đầu bằng 0 và gồm 9 đến 11 chữ số.";
  }
  if (googleMapsUrl && !/^https?:\/\/.+/i.test(googleMapsUrl)) {
    errors.googleMapsUrl = "Liên kết Google Maps phải bắt đầu bằng http:// hoặc https://.";
  }

  return errors;
}

// ===== 2. FORM TẠO / CHỈNH SỬA THÔNG TIN SÂN (DÙNG CHUNG ONBOARDING & MODAL SỬA SÂN) =====
export default function OwnerFieldForm({
  initialValues = null,
  onCancel = null,
  submitLabel = "Lưu thông tin sân",
  isSubmitting = false,
  serverError = "",
  onSubmit,
  wardDropdownPlacement = "bottom",
}) {
  const { wardOptions, isLoading: isLoadingWards } = useFieldWards();

  const [values, setValues] = useState(() => ({
    name: initialValues?.name || "",
    streetAddress: initialValues?.streetAddress || "",
    ward: initialValues?.ward || "",
    city: initialValues?.city || "TP.HCM",
    legacyArea: initialValues?.legacyArea || "",
    phone: initialValues?.phone || "",
    coverImage: initialValues?.coverImage || "",
    googleMapsUrl: initialValues?.googleMapsUrl || "",
  }));

  const [isCustomWardMode, setIsCustomWardMode] = useState(false);
  const [errors, setErrors] = useState({});
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Danh sách Phường/Xã chuẩn từ DB (ẩn dòng rỗng "Chọn Phường/Xã..." khi sân đã có phường)
  const selectWardOptions = useMemo(() => {
    const items = wardOptions.map((item) => ({
      value: item.ward,
      label: item.legacyArea ? `${item.ward} (${item.legacyArea})` : item.ward,
      searchText: `${item.ward} ${item.legacyArea || ""}`,
    }));

    if (!values.ward || isLoadingWards) {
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
  }, [wardOptions, isLoadingWards, values.ward]);

  // Nếu dữ liệu cũ của sân có phường chưa nằm trong danh sách trả về -> tự bật chế độ nhập tay
  const isWardInCatalog = wardOptions.some((item) => item.ward === values.ward);
  const showCustomWardInput =
    isCustomWardMode || (Boolean(values.ward) && !isLoadingWards && !isWardInCatalog);
  const dropdownWardValue = showCustomWardInput ? CUSTOM_WARD_VALUE : values.ward;

  const updateFieldValue = (field, nextValue) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handleSelectWard = (selectedValue) => {
    if (selectedValue === CUSTOM_WARD_VALUE) {
      setIsCustomWardMode(true);
      updateFieldValue("ward", "");
      return;
    }

    setIsCustomWardMode(false);
    const matched = wardOptions.find((item) => item.ward === selectedValue);
    setValues((prev) => ({
      ...prev,
      ward: selectedValue,
      legacyArea: matched?.legacyArea ?? prev.legacyArea,
    }));
    if (errors.ward) {
      setErrors((prev) => ({ ...prev, ward: "" }));
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting || isUploadingImage) return;

    const validationErrors = validateForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    onSubmit({
      name: values.name.trim(),
      streetAddress: values.streetAddress.trim(),
      ward: values.ward.trim(),
      city: "TP.HCM",
      legacyArea: values.legacyArea.trim() || null,
      phone: values.phone.trim(),
      coverImage: values.coverImage.trim() || null,
      googleMapsUrl: values.googleMapsUrl.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* ===== KHỐI 1: ẢNH BÌA SÂN ===== */}
      <FieldImageUpload
        value={values.coverImage}
        fieldName={values.name}
        disabled={isSubmitting}
        onChange={(nextUrl) => updateFieldValue("coverImage", nextUrl)}
        onUploadingChange={setIsUploadingImage}
      />

      {/* ===== KHỐI 2: THÔNG TIN CƠ BẢN ===== */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
        <div className="sm:col-span-7">
          <FormInput
            id="owner-field-name"
            label="Tên sân bóng"
            required
            icon={Building2}
            placeholder="Ví dụ: Sân Bóng Đá Mini Chảo Lửa"
            value={values.name}
            onChange={(e) => updateFieldValue("name", e.target.value)}
            error={errors.name}
          />
        </div>

        <div className="sm:col-span-5">
          <FormInput
            id="owner-field-phone"
            label="Hotline đặt sân"
            required
            icon={Phone}
            placeholder="Ví dụ: 0901234567"
            value={values.phone}
            onChange={(e) => updateFieldValue("phone", e.target.value)}
            error={errors.phone}
          />
        </div>
      </div>

      {/* ===== KHỐI 3: ĐỊA CHỈ & BẢN ĐỒ ===== */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
        <div className="sm:col-span-12">
          <FormInput
            id="owner-field-street"
            label="Số nhà và tên đường"
            required
            icon={MapPin}
            placeholder="Ví dụ: 30 Phan Thúc Duyện"
            value={values.streetAddress}
            onChange={(e) => updateFieldValue("streetAddress", e.target.value)}
            error={errors.streetAddress}
          />
        </div>

        <div className="sm:col-span-5">
          <label
            htmlFor="owner-field-ward"
            className="mb-1.5 block font-body text-xs font-bold text-forest"
          >
            Phường/Xã <span className="text-red-500">*</span>
          </label>
          <SelectOption
            id="owner-field-ward"
            ariaLabel="Chọn Phường hoặc Xã"
            variant="bordered"
            placement={wardDropdownPlacement}
            searchable
            searchPlaceholder="Gõ tên phường hoặc quận cũ..."
            options={selectWardOptions}
            value={dropdownWardValue}
            onChange={handleSelectWard}
          />
          {!showCustomWardInput && errors.ward && (
            <p className="mt-1 font-body text-xs font-semibold text-red-600">{errors.ward}</p>
          )}
        </div>

        <div className="sm:col-span-4">
          <FormInput
            id="owner-field-legacy-area"
            label="Khu vực / Quận cũ"
            placeholder="Tự điền theo Phường/Xã"
            value={values.legacyArea}
            onChange={(e) => updateFieldValue("legacyArea", e.target.value)}
          />
        </div>

        <div className="sm:col-span-3">
          <FormInput
            id="owner-field-city"
            label="Tỉnh / Thành phố"
            showOptional={false}
            value="TP.HCM"
            disabled
            className="h-11 w-full rounded-xl border border-light-green bg-page px-3.5 font-body text-sm font-semibold text-ink-muted cursor-not-allowed"
          />
        </div>

        {showCustomWardInput && (
          <div className="sm:col-span-12">
            <FormInput
              id="owner-field-custom-ward"
              label="Nhập tên Phường/Xã khác"
              required
              placeholder="Ví dụ: Phường Linh Trung"
              value={values.ward}
              onChange={(e) => updateFieldValue("ward", e.target.value)}
              error={errors.ward}
            />
          </div>
        )}

        <div className="sm:col-span-12">
          <FormInput
            id="owner-field-maps"
            label="Đường dẫn Google Maps"
            icon={ExternalLink}
            placeholder="https://maps.google.com/..."
            value={values.googleMapsUrl}
            onChange={(e) => updateFieldValue("googleMapsUrl", e.target.value)}
            error={errors.googleMapsUrl}
          />
        </div>
      </div>

      {/* Thông báo lỗi chung từ máy chủ nếu có */}
      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 font-body text-xs font-semibold text-red-700 sm:text-sm"
        >
          {serverError}
        </div>
      )}

      {/* Nút hành động */}
      <div className="flex items-center justify-end gap-2.5 border-t border-light-green pt-3.5">
        {onCancel && (
          <Button
            variant="secondary"
            size="sm"
            disabled={isSubmitting || isUploadingImage}
            onClick={onCancel}
          >
            Hủy
          </Button>
        )}

        <Button type="submit" size="sm" disabled={isSubmitting || isUploadingImage}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Đang lưu...</span>
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}