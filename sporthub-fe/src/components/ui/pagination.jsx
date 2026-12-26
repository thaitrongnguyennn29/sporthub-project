import { ChevronLeft, ChevronRight } from "lucide-react";

// Tạo danh sách mục phân trang tường minh (tránh trộn kiểu số và chuỗi)
function buildPageItems(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => ({
      type: "page",
      value: idx + 1,
      key: `page-${idx + 1}`,
    }));
  }

  const items = [{ type: "page", value: 1, key: "page-1" }];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) items.push({ type: "ellipsis", key: "ellipsis-start" });
  for (let p = start; p <= end; p += 1) {
    items.push({ type: "page", value: p, key: `page-${p}` });
  }
  if (end < totalPages - 1) items.push({ type: "ellipsis", key: "ellipsis-end" });
  items.push({ type: "page", value: totalPages, key: `page-${totalPages}` });

  return items;
}

// ===== COMPONENT PHÂN TRANG DÙNG CHUNG =====
export default function Pagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  ariaLabel = "Phân trang",
  className = "mt-auto pt-8 flex justify-center",
}) {
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const pageItems = buildPageItems(safePage, totalPages);

  return (
    <div className={className}>
      <nav
        aria-label={ariaLabel}
        className="inline-flex items-center gap-1 rounded-full border border-light-green bg-white/95 p-1 shadow-[0_2px_10px_rgba(24,56,45,0.05)]"
      >
        <button
          type="button"
          aria-label="Trang trước"
          disabled={safePage === 1}
          onClick={() => onPageChange?.(safePage - 1)}
          className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full text-forest transition-colors hover:bg-pale-green disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronLeft size={15} />
        </button>

        {pageItems.map((item) =>
          item.type === "ellipsis" ? (
            <span
              key={item.key}
              className="px-1.5 font-body text-xs text-ink-muted select-none"
            >
              ...
            </span>
          ) : (
            <button
              key={item.key}
              type="button"
              aria-current={item.value === safePage ? "page" : undefined}
              onClick={() => onPageChange?.(item.value)}
              className={`flex h-9 min-w-9 sm:h-8 sm:min-w-8 items-center justify-center rounded-full border px-2.5 font-body text-xs transition-all cursor-pointer ${
                item.value === safePage
                  ? "border-emerald/45 bg-pale-green font-bold text-forest"
                  : "border-transparent font-semibold text-ink-muted hover:bg-pale-green/60 hover:text-forest"
              }`}
            >
              {item.value}
            </button>
          )
        )}

        <button
          type="button"
          aria-label="Trang sau"
          disabled={safePage === totalPages}
          onClick={() => onPageChange?.(safePage + 1)}
          className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full text-forest transition-colors hover:bg-pale-green disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
        >
          <ChevronRight size={15} />
        </button>
      </nav>
    </div>
  );
}
