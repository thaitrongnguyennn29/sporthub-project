import { RotateCcw } from "lucide-react";
import SearchInput from "./search-input";

// ===== THANH BỘ LỌC DÙNG CHUNG CHO CÁC TRANG DANH SÁCH (ADMIN & CHỦ SÂN) =====
export default function DashboardFilterBar({
  tabs = [],
  activeTab = "",
  onTabChange,
  tabAriaLabel = "Lọc theo trạng thái",
  extraFilters = null,
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Tìm kiếm...",
  searchAriaLabel = "Tìm kiếm",
  hasActiveFilter = false,
  onReset,
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-light-green/90 bg-white p-3.5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
      {/* 1. Cụm trái: Khay segmented tabs (1 hàng trượt ngang trên Mobile) */}
      {tabs.length > 0 && (
        <div
          role="tablist"
          aria-label={tabAriaLabel}
          className="inline-flex w-fit max-w-full self-start items-center gap-1 overflow-x-auto rounded-xl border border-light-green/80 bg-pale-green/55 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:self-auto"
        >
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.value;
            return (
              <button
                key={tab.value || "ALL"}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={(e) => {
                  onTabChange?.(tab.value);
                  e.currentTarget.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                    inline: "center",
                  });
                }}
                className={`h-9 sm:h-7 shrink-0 whitespace-nowrap rounded-lg px-3 font-body text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-forest text-white shadow-2xs"
                    : "text-ink-muted hover:bg-mint/65 hover:text-forest"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* 2. Cụm phải: Nút Đặt lại (mọc về trái) + Bộ lọc phụ + Ô tìm kiếm */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {hasActiveFilter && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-10 sm:h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-light-green bg-page px-3 font-body text-sm sm:text-xs font-semibold text-ink-muted transition-colors hover:border-emerald hover:bg-pale-green hover:text-forest whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            <span>Đặt lại</span>
          </button>
        )}

        {extraFilters}

        {onSearchChange && (
          <SearchInput
            value={searchValue}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
            ariaLabel={searchAriaLabel}
            className="w-full sm:w-64"
          />
        )}
      </div>
    </div>
  );
}