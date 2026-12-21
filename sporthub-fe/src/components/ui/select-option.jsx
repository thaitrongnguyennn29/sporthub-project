import { useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { useClickOutside } from "../../hooks/use-click-outside";

function normalizeOption(option) {
  return typeof option === "string" ? { value: option, label: option } : option;
}

// ===== COMPONENT DROPDOWN CHỌN TÙY CHỌN DÙNG CHUNG (SEARCH BAR, ADMIN, CHỦ SÂN) =====
export default function SelectOption({
  label,
  ariaLabel,
  icon: Icon,
  options,
  value,
  onChange,
  isOpen: controlledOpen,
  onToggle,
  isTwoColumns = false,
  size = "md",
  variant = "surface",
  className = "",
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const containerRef = useRef(null);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  // Tự đóng khi click ra ngoài hoặc nhấn Escape ở chế độ tự quản lý
  useClickOutside(containerRef, () => setInternalOpen(false), !isControlled && isOpen);

  const normalizedOptions = options.map(normalizeOption);
  const selectedOption =
    normalizedOptions.find((option) => option.value === value) || normalizedOptions[0];

  const handleToggle = () => {
    if (isControlled) {
      onToggle?.();
    } else {
      setInternalOpen((prev) => !prev);
    }
  };

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    if (!isControlled) {
      setInternalOpen(false);
    }
  };

  const sizeClass =
    size === "sm"
      ? "h-9 px-3 text-xs font-semibold"
      : "h-11 px-3.5 text-sm font-medium";

  const borderClass = isOpen
    ? "border-emerald bg-white ring-2 ring-emerald/15"
    : variant === "bordered"
      ? "border-light-green bg-white hover:border-soft-green"
      : "border-white bg-white hover:border-forest/40";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <span className="mb-1.5 flex items-center gap-1.5 font-heading text-sm font-semibold uppercase tracking-wider text-forest">
          {Icon && <Icon size={14} className="text-emerald shrink-0" />}
          <span>{label}</span>
        </span>
      )}

      <button
        type="button"
        aria-label={ariaLabel || label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleToggle}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border font-body transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/25 ${sizeClass} ${
          value ? "text-forest" : "text-ink-muted"
        } ${borderClass}`}
      >
        <span className="truncate">{selectedOption.label}</span>
        <ChevronDown
          size={size === "sm" ? 14 : 15}
          className={`shrink-0 text-ink-muted transition-transform duration-200 ${
            isOpen ? "rotate-180 text-forest" : ""
          }`}
        />
      </button>

      {/* Bảng xổ xuống */}
      {isOpen && (
        <div
          role="listbox"
          className={`absolute top-[calc(100%+6px)] z-50 rounded-xl border border-light-green bg-white p-1.5 shadow-[0_14px_34px_rgba(14,36,31,0.16)] font-body ${
            isTwoColumns ? "right-0 w-full min-w-[170px]" : "inset-x-0 w-full"
          }`}
        >
          <div
            className={`max-h-60 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
              isTwoColumns ? "grid grid-cols-2 gap-1" : "flex flex-col gap-0.5"
            }`}
          >
            {normalizedOptions.map((option) => {
              const isSelected = option.value === value;
              const isTimeOption = isTwoColumns && option.value !== "";

              return (
                <button
                  key={option.label}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(option.value)}
                  className={`flex items-center rounded-lg py-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    size === "sm" ? "px-2.5 text-xs" : "px-3 text-sm"
                  } ${
                    isTwoColumns && option.value === ""
                      ? "col-span-2 justify-between gap-3"
                      : isTimeOption
                        ? "justify-center gap-1"
                        : "justify-between gap-2"
                  } ${
                    isSelected
                      ? "bg-emerald text-white font-semibold"
                      : "text-ink hover:bg-pale-green hover:text-forest"
                  }`}
                >
                  <span>{option.label}</span>
                  {isSelected && !isTimeOption && (
                    <Check size={14} className="shrink-0 text-white stroke-[2.5]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}