import { Search, X } from "lucide-react";

// ===== Ô TÌM KIẾM DÙNG CHUNG (ICON TRÁI + NÚT XÓA NHANH PHẢI) =====
export default function SearchInput({
  value = "",
  onChange,
  onClear,
  placeholder = "Tìm kiếm...",
  ariaLabel = "Tìm kiếm",
  className = "",
}) {
  return (
    <div className={`relative ${className}`}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
      />
      <input
        type="text"
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 sm:h-9 w-full rounded-xl border border-light-green bg-white pl-9 pr-9 font-body text-base sm:text-xs font-medium text-ink outline-none transition-all placeholder:text-ink-muted/70 hover:border-soft-green focus:border-emerald focus:ring-2 focus:ring-emerald/15"
      />
      {value && (
        <button
          type="button"
          aria-label="Xóa từ khóa tìm kiếm"
          onClick={onClear || (() => onChange(""))}
          className="absolute right-1 top-1/2 -translate-y-1/2 flex size-8 sm:size-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-pale-green hover:text-forest cursor-pointer"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}