import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import FormInput from "../../../../components/ui/form-input";
import Modal from "../../../../components/ui/modal";

// ===== 1. THÂN FORM KHỞI TẠO NHANH 11 CA 90 PHÚT =====
function PricingPresetFormBody({
  defaultFieldType,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}) {
  const [normalPrice, setNormalPrice] = useState("250000");
  const [peakPrice, setPeakPrice] = useState("400000");
  const [depositPercent, setDepositPercent] = useState("30");
  const [errors, setErrors] = useState({});

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = {};
    const parsedNormal = Number(normalPrice);
    const parsedPeak = Number(peakPrice);
    const parsedDeposit = Number(depositPercent);

    if (normalPrice === "" || Number.isNaN(parsedNormal) || parsedNormal < 0) {
      nextErrors.normalPrice = "Giá giờ thường phải là số không âm.";
    }
    if (peakPrice === "" || Number.isNaN(parsedPeak) || parsedPeak < 0) {
      nextErrors.peakPrice = "Giá giờ vàng phải là số không âm.";
    }
    if (
      depositPercent === "" ||
      Number.isNaN(parsedDeposit) ||
      parsedDeposit < 0 ||
      parsedDeposit > 100
    ) {
      nextErrors.depositPercent = "Tỷ lệ cọc phải từ 0 đến 100%.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      fieldType: defaultFieldType,
      normalPrice: Math.round(parsedNormal),
      peakPrice: Math.round(parsedPeak),
      depositPercent: Math.round(parsedDeposit),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
      <div className="rounded-xl border border-champagne bg-page/70 p-3.5 font-body text-xs text-forest leading-relaxed">
        Tự động tạo <strong className="font-bold">11 khung giờ chuẩn 90 phút</strong> từ{" "}
        <strong className="font-bold tabular-nums">05:30 đến 22:00</strong> cho{" "}
        <strong className="font-bold">{defaultFieldType}</strong>. Các ca từ{" "}
        <strong className="font-bold tabular-nums">17:30</strong> trở đi được đánh dấu là giờ vàng.
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <FormInput
          id="preset-normal-price"
          label="Giá giờ thường (VNĐ)"
          required
          type="number"
          min="0"
          step="10000"
          value={normalPrice}
          onChange={(e) => {
            setNormalPrice(e.target.value);
            if (errors.normalPrice) setErrors((prev) => ({ ...prev, normalPrice: "" }));
          }}
          error={errors.normalPrice}
        />

        <FormInput
          id="preset-peak-price"
          label="Giá giờ vàng từ 17:30 (VNĐ)"
          required
          type="number"
          min="0"
          step="10000"
          value={peakPrice}
          onChange={(e) => {
            setPeakPrice(e.target.value);
            if (errors.peakPrice) setErrors((prev) => ({ ...prev, peakPrice: "" }));
          }}
          error={errors.peakPrice}
        />
      </div>

      <FormInput
        id="preset-deposit-percent"
        label="Tỷ lệ đặt cọc áp dụng (%)"
        required
        type="number"
        min="0"
        max="100"
        value={depositPercent}
        onChange={(e) => {
          setDepositPercent(e.target.value);
          if (errors.depositPercent) setErrors((prev) => ({ ...prev, depositPercent: "" }));
        }}
        error={errors.depositPercent}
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
        <Button type="submit" variant="gold" size="sm" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Đang khởi tạo...</span>
            </>
          ) : (
            <>
              <Sparkles className="size-4" aria-hidden="true" />
              <span>Tạo 11 khung giờ</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

// ===== 2. HỘP THOẠI KHỞI TẠO NHANH BỘ GIÁ MẪU =====
export default function PricingPresetModal({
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
      labelledBy="owner-pricing-preset-modal-title"
      title="Tạo nhanh 11 ca 90 phút"
      headerExtra={
        <Badge tone="forest" size="sm">
          {defaultFieldType}
        </Badge>
      }
      description="Khởi tạo toàn bộ bảng giá trong ngày chỉ với 1 bước, sau đó có thể chỉnh lẻ từng ca."
      maxWidth="max-w-lg"
    >
      <PricingPresetFormBody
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