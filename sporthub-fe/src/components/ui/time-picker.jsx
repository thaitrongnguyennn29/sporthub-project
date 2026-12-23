import { useEffect, useRef, useState } from "react";
import { Check, Clock } from "lucide-react";
import { useClickOutside } from "../../hooks/use-click-outside";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

// ===== COMPONENT CHỌN GIỜ 24H (00–23 | 00–59) DÙNG CHUNG CHO SEARCH BAR & MODAL =====
export default function TimePicker({
  id,
  label,
  ariaLabel,
  required = false,
  value = "",
  onChange,
  placeholder = "Chọn giờ",
  allowEmpty = false,
  emptyLabel = "Mọi khung giờ",
  variant = "bordered",
  error = "",
  isOpen: controlledOpen,
  onToggle,
  onClose,
  className = "",
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const containerRef = useRef(null);
  const hourColRef = useRef(null);
  const minuteColRef = useRef(null);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const closePicker = () => {
    if (isControlled) {
      onClose?.();
    } else {
      setInternalOpen(false);
    }
  };

  useClickOutside(containerRef, () => setInternalOpen(false), !isControlled && isOpen);
  // Khi mở bảng chọn, chỉ cuộn nội bộ trong từng cột
  useEffect(() => {
    if (!isOpen) return;
    [hourColRef.current, minuteColRef.current].forEach((colEl) => {
      if (!colEl) return;
      const selectedEl = colEl.querySelector('[data-selected="true"]');
      if (!selectedEl) return;
      colEl.scrollTop =
        selectedEl.offsetTop - (colEl.clientHeight - selectedEl.clientHeight) / 2;
    });
  }, [isOpen]);

  const [selectedHour = "", selectedMinute = ""] = value ? value.split(":") : ["", ""];

  const handleToggle = () => {
    if (isControlled) {
      onToggle?.();
    } else {
      setInternalOpen((prev) => !prev);
    }
  };

  const handleSelectHour = (hourStr) => {
    onChange?.(`${hourStr}:${selectedMinute || "00"}`);
  };

  const handleSelectMinute = (minuteStr) => {
    onChange?.(`${selectedHour || "00"}:${minuteStr}`);
    closePicker();
  };

  const handleSelectEmpty = () => {
    onChange?.("");
    closePicker();
  };

  const isSurface = variant === "surface";
  const triggerBorderClass = error
    ? "border-red-400 bg-white ring-2 ring-red-100"
    : isOpen
      ? "border-emerald bg-white ring-2 ring-emerald/15"
      : isSurface
        ? "border-white bg-white hover:border-forest/40"
        : "border-light-green bg-white hover:border-soft-green";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label &&
        (isSurface ? (
          <span className="mb-1.5 flex items-center gap-1.5 font-heading text-sm font-semibold uppercase tracking-wider text-forest">
            <Clock size={14} className="shrink-0 text-emerald" aria-hidden="true" />
            <span>{label}</span>
          </span>
        ) : (
          <label
            htmlFor={id}
            className="mb-1.5 block font-body text-xs font-bold text-forest"
          >
            {label} {required && <span className="text-red-500">*</span>}
          </label>
        ))}

      <button
        id={id}
        type="button"
        aria-label={ariaLabel || label || "Chọn giờ"}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={handleToggle}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border px-3.5 font-body text-sm font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/25 ${
          value ? "font-semibold text-forest tabular-nums" : "text-ink-muted"
        } ${triggerBorderClass}`}
      >
        <span className="truncate">
          {value || (allowEmpty ? emptyLabel : placeholder)}
        </span>
        <Clock
          size={15}
          aria-hidden="true"
          className={`shrink-0 transition-colors ${isOpen ? "text-forest" : "text-emerald"}`}
        />
      </button>

      {error && (
        <p className="mt-1 font-body text-xs font-semibold text-red-600">{error}</p>
      )}

      {/* Bảng chọn 2 cột cân đối, bằng khít chiều rộng ô input */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Chọn giờ và phút"
          className="absolute right-0 top-[calc(100%+6px)] z-50 w-40 rounded-xl border border-light-green bg-white p-2 shadow-[0_14px_34px_rgba(14,36,31,0.18)] font-body"
        >
          {allowEmpty && (
            <button
              type="button"
              onClick={handleSelectEmpty}
              className={`mb-1.5 flex h-8 w-full items-center justify-between rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                !value
                  ? "bg-emerald text-white"
                  : "text-forest hover:bg-pale-green"
              }`}
            >
              <span className="truncate">{emptyLabel}</span>
              {!value && <Check size={14} aria-hidden="true" className="shrink-0 stroke-[2.5]" />}
            </button>
          )}

          <div
            className={`grid grid-cols-2 divide-x divide-light-green/70 ${
              allowEmpty ? "border-t border-light-green/70 pt-1.5" : ""
            }`}
          >
            {/* Cột 1: 00 – 23 */}
            <div className="pr-1.5">
              <p className="mb-1 text-center font-heading text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Giờ
              </p>
              <div
                ref={hourColRef}
                className="relative max-h-44 space-y-0.5 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {HOURS.map((hourStr) => {
                  const isSelected = hourStr === selectedHour;
                  return (
                    <button
                      key={hourStr}
                      type="button"
                      data-selected={isSelected}
                      onClick={() => handleSelectHour(hourStr)}
                      className={`flex h-8 w-full items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-emerald text-white shadow-2xs"
                          : "text-forest hover:bg-pale-green"
                      }`}
                    >
                      {hourStr}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cột 2: 00 – 59 */}
            <div className="pl-1.5">
              <p className="mb-1 text-center font-heading text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Phút
              </p>
              <div
                ref={minuteColRef}
                className="relative max-h-44 space-y-0.5 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {MINUTES.map((minuteStr) => {
                  const isSelected = Boolean(selectedHour) && minuteStr === selectedMinute;
                  return (
                    <button
                      key={minuteStr}
                      type="button"
                      data-selected={isSelected}
                      onClick={() => handleSelectMinute(minuteStr)}
                      className={`flex h-8 w-full items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-emerald text-white shadow-2xs"
                          : "text-forest hover:bg-pale-green"
                      }`}
                    >
                      {minuteStr}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}