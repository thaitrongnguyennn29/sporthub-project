import { useState } from "react";
import { Clock, Loader2 } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import FormInput from "../../../../components/ui/form-input";
import Modal from "../../../../components/ui/modal";
import TimePicker from "../../../../components/ui/time-picker";
import ToggleSwitch from "../../../../components/ui/toggle-switch";
import {
  formatMinutesToTime,
  getSlotDurationMinutes,
  parseTimeToMinutes,
} from "../../../../utils/datetime-utils";

const DURATION_OPTIONS = [60, 90, 120];
const MIN_OPEN_MINUTES = 5 * 60; // 05:00
const MAX_CLOSE_MINUTES = 23 * 60 + 30; // 23:30

function resolveInitialDuration(rule) {
  if (!rule) return 90;
  const detected = getSlotDurationMinutes(rule.startTime, rule.endTime);
  return DURATION_OPTIONS.includes(detected) ? detected : 90;
}

// ===== 1. THÂN FORM THÊM / SỬA KHUNG GIỜ & GIÁ =====
function PricingRuleFormBody({
  rule,
  fieldType,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(rule);
  const [startTime, setStartTime] = useState(rule?.startTime || "17:30");
  const [durationMinutes, setDurationMinutes] = useState(() => resolveInitialDuration(rule));
  const [price, setPrice] = useState(rule?.price != null ? String(rule.price) : "300000");
  const [depositPercent, setDepositPercent] = useState(
    rule?.depositPercent != null ? String(rule.depositPercent) : "30"
  );
  const [isPeakHour, setIsPeakHour] = useState(Boolean(rule?.isPeakHour));
  const [allowPayLater, setAllowPayLater] = useState(rule ? Boolean(rule.allowPayLater) : true);
  const [errors, setErrors] = useState({});

  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = startMinutes != null ? startMinutes + durationMinutes : null;
  const isStartTooEarly = startMinutes != null && startMinutes < MIN_OPEN_MINUTES;
  const isEndTooLate = endMinutes != null && endMinutes > MAX_CLOSE_MINUTES;
  const computedEndTime =
    endMinutes != null && !isEndTooLate ? formatMinutesToTime(endMinutes) : "";

  const effectiveAllowPayLater = isPeakHour ? false : allowPayLater;

  const handleTogglePeakHour = (checked) => {
    setIsPeakHour(checked);
    if (checked) {
      setAllowPayLater(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = {};
    const parsedPrice = Number(price);
    const parsedDeposit = Number(depositPercent);

    if (startMinutes == null) {
      nextErrors.startTime = "Vui lòng chọn giờ bắt đầu.";
    } else if (isStartTooEarly) {
      nextErrors.startTime = "Giờ bắt đầu hợp lệ từ 05:00 trở đi.";
    } else if (isEndTooLate) {
      nextErrors.startTime = "Giờ kết thúc vượt quá 23:30, vui lòng chọn giờ sớm hơn.";
    }

    if (price === "" || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      nextErrors.price = "Giá thuê phải là số không âm.";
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
      fieldType,
      startTime,
      endTime: computedEndTime,
      price: Math.round(parsedPrice),
      isPeakHour,
      allowPayLater: effectiveAllowPayLater,
      depositPercent: Math.round(parsedDeposit),
      isActive: rule ? Boolean(rule.isActive) : true,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 px-6 py-5">
      {/* 1. Thời lượng ca */}
      <div>
        <span className="mb-1.5 block font-body text-xs font-bold text-forest">
          Thời lượng ca <span className="text-red-500">*</span>
        </span>
        <div className="grid grid-cols-3 gap-2">
          {DURATION_OPTIONS.map((mins) => {
            const selected = durationMinutes === mins;
            return (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  setDurationMinutes(mins);
                  if (errors.startTime) setErrors((prev) => ({ ...prev, startTime: "" }));
                }}
                className={`h-11 rounded-xl border font-body text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                  selected
                    ? "border-emerald bg-pale-green text-forest ring-2 ring-emerald/15"
                    : "border-light-green bg-white text-ink-muted hover:border-emerald/50 hover:text-forest"
                }`}
              >
                {mins} phút
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Giờ bắt đầu + Giờ kết thúc tự tính */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <TimePicker
          id="pricing-start-time"
          label="Giờ bắt đầu (05:00 – 22:30)"
          required
          value={startTime}
          onChange={(nextTime) => {
            setStartTime(nextTime);
            if (errors.startTime) setErrors((prev) => ({ ...prev, startTime: "" }));
          }}
          error={errors.startTime}
        />

        <div>
          <span className="mb-1.5 block font-body text-xs font-bold text-forest">
            Giờ kết thúc (tự tính)
          </span>
          <div
            className={`flex h-11 items-center justify-between rounded-xl border px-3.5 font-body text-sm font-semibold tabular-nums ${
              isEndTooLate || isStartTooEarly
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-light-green bg-page text-forest"
            }`}
          >
            <span className="flex items-center gap-2">
              <Clock className="size-4 shrink-0 text-emerald" aria-hidden="true" />
              <span>
                {isStartTooEarly
                  ? "Từ 05:00 trở đi"
                  : isEndTooLate
                    ? "Vượt quá 23:30"
                    : computedEndTime
                      ? `${startTime} – ${computedEndTime}`
                      : "--:--"}
              </span>
            </span>
            {computedEndTime && (
              <span className="font-body text-xs font-medium text-ink-muted">
                {durationMinutes}p
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 3. Giá thuê + Tỷ lệ cọc */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <FormInput
          id="pricing-price"
          label="Giá thuê (VNĐ)"
          required
          type="number"
          min="0"
          step="10000"
          value={price}
          onChange={(e) => {
            setPrice(e.target.value);
            if (errors.price) setErrors((prev) => ({ ...prev, price: "" }));
          }}
          error={errors.price}
        />

        <FormInput
          id="pricing-deposit"
          label="Tỷ lệ cọc (%)"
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
      </div>

      {/* 4. Chính sách giờ vàng (checkbox) & trả sau (toggle switch) */}
      <div className="divide-y divide-light-green/75 rounded-xl border border-light-green bg-page/60">
        <div className="flex items-start gap-3 p-3.5">
          <input
            id="pricing-rule-peak-hour"
            type="checkbox"
            checked={isPeakHour}
            onChange={(e) => handleTogglePeakHour(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 rounded border-light-green accent-emerald cursor-pointer"
          />
          <label
            htmlFor="pricing-rule-peak-hour"
            className="flex-1 font-body text-xs text-forest leading-snug cursor-pointer"
          >
            <strong className="block font-bold">Đánh dấu là khung giờ vàng</strong>
            <span className="mt-0.5 block text-ink-muted">
              Bắt buộc đặt cọc hoặc chuyển khoản trước (tự động tắt thanh toán sau).
            </span>
          </label>
        </div>

        <div
          className={`flex items-center justify-between gap-4 p-3.5 ${
            isPeakHour ? "opacity-55" : ""
          }`}
        >
          <div className="font-body text-xs text-forest leading-snug">
            <strong className="font-bold">Cho phép thanh toán sau tại sân</strong>
            <span className="mt-0.5 block text-ink-muted">
              Người chơi có thể đặt giữ ca mà không cần chuyển khoản trước.
            </span>
          </div>

          <ToggleSwitch
            checked={effectiveAllowPayLater}
            disabled={isPeakHour}
            ariaLabel="Cho phép thanh toán sau tại sân"
            onChange={setAllowPayLater}
          />
        </div>
      </div>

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
          ) : isEditing ? (
            "Lưu thay đổi"
          ) : (
            "Thêm khung giờ"
          )}
        </Button>
      </div>
    </form>
  );
}

// ===== 2. HỘP THOẠI THÊM / SỬA KHUNG GIỜ & GIÁ =====
export default function PricingRuleModal({
  isOpen,
  rule = null,
  defaultFieldType = "Sân 5",
  isSubmitting = false,
  serverError = "",
  onClose,
  onSubmit,
}) {
  const [formSession, setFormSession] = useState(0);
  const isEditing = Boolean(rule);
  const activeFieldType = rule?.fieldType || defaultFieldType || "Sân 5";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeDisabled={isSubmitting}
      onAfterClose={() => setFormSession((prev) => prev + 1)}
      labelledBy="owner-pricing-rule-modal-title"
      title={isEditing ? "Chỉnh sửa khung giờ & giá" : "Thêm khung giờ mới"}
      headerExtra={
        <Badge tone="forest" size="sm">
          {activeFieldType}
        </Badge>
      }
      description="Khung giờ hoạt động từ 05:00 đến 23:30, không chồng lấn với ca đang bật cùng loại sân."
      maxWidth="max-w-lg"
      panelClassName="overflow-visible rounded-2xl border border-light-green bg-white shadow-2xl"
    >
      <PricingRuleFormBody
        key={`${rule?.id ?? "new"}-${activeFieldType}-${formSession}`}
        rule={rule}
        fieldType={activeFieldType}
        isSubmitting={isSubmitting}
        serverError={serverError}
        onClose={onClose}
        onSubmit={onSubmit}
      />
    </Modal>
  );
}