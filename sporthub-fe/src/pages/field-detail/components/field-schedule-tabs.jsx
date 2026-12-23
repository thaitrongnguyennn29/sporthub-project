import { Lock, Zap } from "lucide-react";
import { formatShortPrice } from "../../../utils/format-utils";
import { getUniqueSlotDurations } from "../../../utils/date-utils";
import ScheduleGridShell from "../../../components/schedule/schedule-grid-shell";

// ===== 1. CHÚ THÍCH TRẠNG THÁI & MÀU Ô LỊCH NGƯỜI CHƠI =====
const SLOT_LEGEND_ITEMS = [
  { label: "Trống (trả sau 0đ)", swatchClass: "border-soft-green bg-white" },
  { label: "Giờ vàng (cần cọc QR)", swatchClass: "border-champagne bg-[#FEF9EC]" },
  { label: "Đang chọn", swatchClass: "border-forest bg-emerald" },
  { label: "Đã đặt", swatchClass: "border-slate-200 bg-slate-100" },
  { label: "Qua giờ", symbol: "—" },
];

const SLOT_TONE = {
  selected: "border-forest bg-emerald text-white shadow-sm ring-2 ring-emerald/20",
  peak: "border-champagne bg-[#FEF9EC] text-forest hover:border-gold hover:bg-[#FCF2D6]",
  regular: "border-soft-green/75 bg-white text-forest hover:border-emerald hover:bg-pale-green/60",
};

// ===== 2. Ô ĐẶT SÂN PHÍA NGƯỜI CHƠI =====
function SlotCell({ status, price, isPeakHour, isSelected, onSelect }) {
  if (status === "PAST") {
    return (
      <div
        aria-label="Qua giờ"
        className="flex h-13 items-center justify-center text-sm font-bold text-slate-300"
      >
        —
      </div>
    );
  }

  // HOLDING (đang giữ chỗ chờ thanh toán) hiển thị giống BOOKED
  if (status === "BOOKED" || status === "HOLDING") {
    return (
      <div className="flex h-13 items-center justify-center gap-1 rounded-xl bg-slate-100 font-body text-xs font-semibold text-slate-400">
        <Lock size={11} aria-hidden="true" />
        Đã đặt
      </div>
    );
  }

  const tone = isSelected ? "selected" : isPeakHour ? "peak" : "regular";

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onSelect}
      className={`flex h-13 w-full flex-col items-center justify-center rounded-xl border px-1.5 transition-all cursor-pointer ${SLOT_TONE[tone]}`}
    >
      <span className="font-heading text-base font-bold leading-none tabular-nums">
        {formatShortPrice(price)}
      </span>

      {isPeakHour && (
        <span
          className={`mt-1 inline-flex items-center gap-0.5 font-body text-xs font-semibold leading-none ${
            isSelected ? "text-champagne" : "text-[#9A7414]"
          }`}
        >
          <Zap
            size={9}
            aria-hidden="true"
            className={isSelected ? "fill-champagne text-champagne" : "fill-gold text-gold"}
          />
          Cần cọc
        </span>
      )}
    </button>
  );
}

// ===== 3. BẢNG LỊCH THEO TAB LOẠI SÂN (SÂN 5 / 7 / 11) =====
export default function FieldScheduleTabs({
  scheduleGroups = [],
  activeType,
  selectedBooking,
  isLoading = false,
  errorMessage = "",
  onRetry,
  onChangeType,
  onSelectSlot,
}) {
  return (
    <ScheduleGridShell
      scheduleGroups={scheduleGroups}
      activeType={activeType}
      isLoading={isLoading}
      errorMessage={errorMessage}
      onRetry={onRetry}
      onChangeType={onChangeType}
      loadingMessage="Đang tải lịch sân trống..."
      emptyDescription="Cụm sân hiện chưa mở khung giờ đặt trực tuyến hoặc đang bảo trì."
      legendItems={SLOT_LEGEND_ITEMS}
      selectedSubFieldId={selectedBooking?.subField.id}
      selectedSlotId={selectedBooking?.slot.id}
      renderTabMeta={(group, isActive) => (
        <span
          className={`font-body text-xs font-semibold whitespace-nowrap tabular-nums ${
            isActive ? "text-emerald" : "text-ink-muted/80"
          }`}
        >
          {group.availableCount} ca trống
        </span>
      )}
      renderHeaderSummary={(activeGroup) => {
        const priceRangeText =
          activeGroup.minPrice === activeGroup.maxPrice
            ? formatShortPrice(activeGroup.minPrice)
            : `${formatShortPrice(activeGroup.minPrice)} – ${formatShortPrice(activeGroup.maxPrice)}`;
        const durations = getUniqueSlotDurations(activeGroup.slots);
        const durationUnit = durations.length === 1 ? `${durations[0]} phút` : "ca";

        return (
          <p className="flex flex-wrap items-center gap-2 font-body text-xs font-medium text-ink-muted">
            <span>{activeGroup.subFields.length} sân con</span>
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-emerald/75" />
            <span>
              Giá <strong className="text-forest">{priceRangeText}</strong> / {durationUnit}
            </span>
          </p>
        );
      }}
      renderCell={(subField, slot, slotIdx) => (
        <SlotCell
          status={subField.statuses[slotIdx]}
          price={slot.price}
          isPeakHour={slot.isPeakHour}
          isSelected={
            selectedBooking?.subField.id === subField.id &&
            selectedBooking?.slot.id === slot.id
          }
          onSelect={() => onSelectSlot(subField, slot)}
        />
      )}
    />
  );
}