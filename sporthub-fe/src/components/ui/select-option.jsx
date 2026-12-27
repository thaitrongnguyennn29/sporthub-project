import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Check, Search } from "lucide-react";
import { useClickOutside } from "../../hooks/use-click-outside";
import {
  matchesNormalizedKeyword,
  normalizeVietnameseText,
} from "../../utils/text-utils";

function normalizeOption(option) {
  return typeof option === "string" ? { value: option, label: option } : option;
}

// ===== COMPONENT DROPDOWN CHỌN TÙY CHỌN DÙNG CHUNG (SEARCH BAR, ADMIN, CHỦ SÂN) =====
export default function SelectOption({
  id,
  label,
  ariaLabel,
  icon: Icon,
  options,
  value,
  onChange,
  isOpen: controlledOpen,
  onToggle,
  isTwoColumns = false,
  searchable = false,
  searchPlaceholder = "Tìm nhanh...",
  size = "md",
  variant = "surface",
  className = "",
  placement = "bottom",
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  useEffect(() => {
    if (isOpen && searchable) {
      searchInputRef.current?.focus();
    }
  }, [isOpen, searchable]);

  const closeDropdown = () => {
    setInternalOpen(false);
    setSearchQuery("");
  };

  // Tự đóng khi click ra ngoài hoặc nhấn Escape ở chế độ tự quản lý
  useClickOutside(containerRef, closeDropdown, !isControlled && isOpen);

  const normalizedOptions = useMemo(
    () => options.map(normalizeOption),
    [options],
  );
  const selectedOption =
    normalizedOptions.find((option) => option.value === value) ||
    normalizedOptions[0];

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) return normalizedOptions;
    const keyword = normalizeVietnameseText(searchQuery);
    return normalizedOptions.filter(
      (option) =>
        option.alwaysVisible ||
        matchesNormalizedKeyword(option.searchText || option.label, keyword),
    );
  }, [normalizedOptions, searchable, searchQuery]);

  const handleToggle = () => {
    if (isControlled) {
      onToggle?.();
    } else {
      setInternalOpen((prev) => {
        if (prev) setSearchQuery("");
        return !prev;
      });
    }
  };

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    setSearchQuery("");
    if (!isControlled) {
      setInternalOpen(false);
    }
  };

  const sizeClass =
    size === "sm"
      ? "h-10 sm:h-9 px-3 text-sm sm:text-xs font-semibold"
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
          {Icon && (
            <Icon
              size={14}
              className="text-emerald shrink-0"
              aria-hidden="true"
            />
          )}
          <span>{label}</span>
        </span>
      )}

      <button
        id={id}
        type="button"
        aria-label={ariaLabel || label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={handleToggle}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border font-body transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/25 ${sizeClass} ${
          value ? "text-forest" : "text-ink-muted"
        } ${borderClass}`}
      >
        <span className="truncate">{selectedOption?.label || ""}</span>
        <ChevronDown
          size={size === "sm" ? 14 : 15}
          aria-hidden="true"
          className={`shrink-0 text-ink-muted transition-transform duration-200 ${
            isOpen ? "rotate-180 text-forest" : ""
          }`}
        />
      </button>

      {/* Bảng xổ xuống */}
      {isOpen && (
        <div
          role="listbox"
          className={`absolute z-50 rounded-xl border border-light-green bg-white p-1.5 shadow-[0_14px_34px_rgba(14,36,31,0.16)] font-body ${
            placement === "top" ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"
          } ${isTwoColumns ? "right-0 w-full min-w-[170px]" : "inset-x-0 w-full"}`}
        >
          {searchable && (
            <div className="mb-1.5 border-b border-light-green/70 pb-1.5">
              <div className="relative">
                <Search
                  size={14}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-10 sm:h-9 w-full rounded-lg border border-light-green bg-page/60 pl-8 pr-3 font-body text-base sm:text-xs font-medium text-ink placeholder:text-ink-muted/70 focus:border-emerald focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          <div
            className={`max-h-60 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
              isTwoColumns ? "grid grid-cols-2 gap-1" : "flex flex-col gap-0.5"
            }`}
          >
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-2.5 text-center font-body text-xs text-ink-muted">
                Không tìm thấy kết quả phù hợp.
              </p>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = option.value === value;
                const isTimeOption = isTwoColumns && option.value !== "";

                return (
                  <button
                    key={`${option.value}-${option.label}`}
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
                    <span className="truncate">{option.label}</span>
                    {isSelected && !isTimeOption && (
                      <Check
                        size={14}
                        aria-hidden="true"
                        className="shrink-0 text-white stroke-[2.5]"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
