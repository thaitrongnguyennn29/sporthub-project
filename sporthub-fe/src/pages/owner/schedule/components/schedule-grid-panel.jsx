import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, Plus, Wrench, Zap } from "lucide-react";
import ScheduleDateBar from "../../../../components/schedule/schedule-date-bar";
import ScheduleGridShell from "../../../../components/schedule/schedule-grid-shell";
import Button from "../../../../components/ui/button";
import { getOwnerSchedule } from "../../../../services/owner-api";
import { TODAY_DATE, formatScheduleDurationLabel } from "../../../../utils/datetime-utils";
import { formatShortPrice } from "../../../../utils/format-utils";

// ===== 1. CHÚ THÍCH 6 TRẠNG THÁI Ô LỊCH CHỦ SÂN =====
const OWNER_LEGEND_ITEMS = [
  { label: "Trống (click tạo đơn)", swatchClass: "border-soft-green bg-white" },
  { label: "Đã thu đủ", swatchClass: "border-emerald/40 bg-pale-green" },
  { label: "Chờ thu / Đã cọc", swatchClass: "border-amber-300 bg-amber-50" },
  { label: "Giữ chỗ QR", swatchClass: "border-sky-200 bg-sky-50" },
  { label: "Bảo trì", swatchClass: "border-slate-200 bg-slate-100" },
  { label: "Qua giờ", symbol: "—" },
];

// ===== 2. Ô LỊCH VẬN HÀNH PHÍA CHỦ SÂN =====
function OwnerSlotCell({ cell, slot, onSelectAvailable, onSelectBooking }) {
  const state = cell?.state;
  const booking = cell?.booking;

  if (state === "PAST") {
    return (
      <div
        aria-label="Qua giờ"
        className="flex h-14 items-center justify-center text-sm font-bold text-slate-300"
      >
        —
      </div>
    );
  }

  if (state === "MAINTENANCE") {
    return (
      <div className="flex h-14 items-center justify-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/90 px-2 font-body text-[11px] font-semibold text-slate-400">
        <Wrench className="size-3 shrink-0" aria-hidden="true" />
        <span>Bảo trì</span>
      </div>
    );
  }

  if (state === "HOLDING" && booking) {
    return (
      <button
        type="button"
        onClick={() => onSelectBooking(booking)}
        className="flex h-14 w-full flex-col items-center justify-center rounded-xl border border-sky-200 bg-sky-50 px-2 text-center transition-colors hover:border-sky-300 hover:bg-sky-100/70 cursor-pointer"
      >
        <span className="max-w-full truncate font-body text-xs font-bold text-sky-900">
          {booking.customerName}
        </span>
        <span className="mt-0.5 inline-flex items-center gap-1 font-body text-[11px] font-semibold text-sky-700">
          <Clock3 className="size-3 shrink-0" aria-hidden="true" />
          <span>Giữ chỗ QR</span>
        </span>
      </button>
    );
  }

  if (state === "BOOKED_PAID" && booking) {
    return (
      <button
        type="button"
        onClick={() => onSelectBooking(booking)}
        className="flex h-14 w-full flex-col items-center justify-center rounded-xl border border-emerald/30 bg-pale-green px-2 text-center transition-colors hover:border-emerald hover:bg-mint/70 cursor-pointer"
      >
        <span className="max-w-full truncate font-body text-xs font-bold text-forest">
          {booking.customerName}
        </span>
        <span className="mt-0.5 inline-flex items-center gap-1 font-body text-[11px] font-semibold text-emerald">
          <CheckCircle2 className="size-3 shrink-0" aria-hidden="true" />
          <span>Đã thu đủ</span>
        </span>
      </button>
    );
  }

  if (state === "BOOKED_UNPAID" && booking) {
    const remainingText = formatShortPrice(booking.remainingAmount || booking.totalAmount);
    const prefix = booking.paymentStatus === "PARTIALLY_PAID" ? "Còn" : "Thu";

    return (
      <button
        type="button"
        onClick={() => onSelectBooking(booking)}
        className="flex h-14 w-full flex-col items-center justify-center rounded-xl border border-amber-300 bg-amber-50 px-2 text-center transition-colors hover:border-amber-400 hover:bg-amber-100/80 cursor-pointer"
      >
        <span className="max-w-full truncate font-body text-xs font-bold text-amber-950">
          {booking.customerName}
        </span>
        <span className="mt-0.5 font-body text-[11px] font-bold text-amber-700 tabular-nums">
          {prefix} {remainingText}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onSelectAvailable}
      className={`group flex h-14 w-full flex-col items-center justify-center rounded-xl border px-1.5 transition-all cursor-pointer ${
        slot.isPeakHour
          ? "border-champagne bg-amber-50/40 text-forest hover:border-gold hover:bg-amber-50"
          : "border-soft-green/75 bg-white text-forest hover:border-emerald hover:bg-pale-green/60"
      }`}
    >
      <span className="font-heading text-base font-bold leading-none tabular-nums">
        {formatShortPrice(slot.price)}
      </span>
      <span className="mt-1 inline-flex items-center gap-0.5 font-body text-[11px] font-semibold leading-none text-ink-muted group-hover:text-emerald">
        {slot.isPeakHour ? (
          <>
            <Zap className="size-2.5 fill-gold text-gold" aria-hidden="true" />
            <span>Giờ vàng</span>
          </>
        ) : (
          <>
            <Plus className="size-3" aria-hidden="true" />
            <span>Đặt sân</span>
          </>
        )}
      </span>
    </button>
  );
}

// ===== 3. TAB LƯỚI LỊCH VẬN HÀNH (TỰ QUẢN LÝ NGÀY + GỌI API) =====
export default function ScheduleGridPanel({
  fieldId,
  refreshTick = 0,
  onRefresh,
  onSelectAvailable,
  onSelectBooking,
}) {
  const [selectedDate, setSelectedDate] = useState(TODAY_DATE);
  const [activeType, setActiveType] = useState("");
  const [scheduleState, setScheduleState] = useState({
    fieldId: null,
    date: "",
    groups: [],
    error: "",
  });

  useEffect(() => {
    if (!fieldId) return;
    let isCancelled = false;

    getOwnerSchedule(fieldId, selectedDate)
      .then((res) => {
        if (isCancelled) return;
        setScheduleState({
          fieldId,
          date: selectedDate,
          groups: res?.groups || [],
          error: "",
        });
      })
      .catch((err) => {
        if (isCancelled) return;
        setScheduleState((prev) => ({
          fieldId,
          date: selectedDate,
          groups: prev.fieldId === fieldId ? prev.groups : [],
          error: err.message || "Không thể tải lưới lịch của sân.",
        }));
      });

    return () => {
      isCancelled = true;
    };
  }, [fieldId, selectedDate, refreshTick]);

  const isSameField = scheduleState.fieldId === fieldId;
  const isLoading = !isSameField || scheduleState.date !== selectedDate;
  const scheduleGroups = isSameField ? scheduleState.groups : [];
  const errorMessage = isLoading ? "" : scheduleState.error;

  const activeGroup =
    scheduleGroups.find((g) => g.type === activeType) || scheduleGroups[0];
  const durationLabel = formatScheduleDurationLabel(activeGroup?.slots);

  return (
    <>
      <ScheduleDateBar
        title="Lịch vận hành"
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        durationLabel={durationLabel}
        allowPast
      />

      <ScheduleGridShell
        fillHeight
        scheduleGroups={scheduleGroups}
        activeType={activeType}
        isLoading={isLoading}
        errorMessage={errorMessage}
        onRetry={onRefresh}
        onChangeType={setActiveType}
        loadingMessage="Đang tải lưới lịch vận hành..."
        emptyTitle="Chưa có lịch hoạt động cho ngày này"
        emptyDescription="Hãy đảm bảo sân con và khung giờ bảng giá đang được bật cho loại sân tương ứng."
        emptyAction={
          <Button size="xs" to="/owner/field">
            Mở Quản lý sân
          </Button>
        }
        colHeaderLabel="Sân con"
        slotColMinWidthClass="min-w-[122px]"
        legendItems={OWNER_LEGEND_ITEMS}
        renderTabMeta={(group, isActive) => (
          <span
            className={`font-body text-xs font-semibold whitespace-nowrap tabular-nums ${
              isActive ? "text-emerald" : "text-ink-muted/80"
            }`}
          >
            {group.availableCount} trống
          </span>
        )}
        renderHeaderSummary={(group) => (
          <div className="flex flex-wrap items-center gap-2 font-body text-xs font-medium text-ink-muted tabular-nums">
            <span>
              <strong className="text-forest">{group.availableCount}</strong> trống
            </span>
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-emerald/60" />
            <span>
              <strong className="text-forest">{group.bookedCount}</strong> đã đặt
            </span>
            {group.unpaidCount > 0 && (
              <>
                <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-amber-400" />
                <span className="font-semibold text-amber-700">{group.unpaidCount} chờ thu</span>
              </>
            )}
          </div>
        )}
        renderSubFieldCell={(subField) => (
          <div className="flex flex-col items-center">
            <span>{subField.name}</span>
            {subField.status === "MAINTENANCE" && (
              <span className="mt-0.5 rounded bg-amber-50 px-1.5 py-0.5 font-body text-[10px] font-semibold normal-case tracking-normal text-amber-700">
                Bảo trì
              </span>
            )}
          </div>
        )}
        renderCell={(subField, slot, slotIdx) => (
          <OwnerSlotCell
            cell={subField.cells?.[slotIdx]}
            slot={slot}
            onSelectAvailable={() =>
              onSelectAvailable({ subField, slot, date: selectedDate })
            }
            onSelectBooking={onSelectBooking}
          />
        )}
      />
    </>
  );
}