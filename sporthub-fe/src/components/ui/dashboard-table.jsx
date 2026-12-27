import { ArrowLeftRight } from "lucide-react";

// ===== VỎ BẢNG DỮ LIỆU DÙNG CHUNG (CUỘN NỘI BỘ + STICKY HEADER + TRẠNG THÁI RỖNG) =====
export default function DashboardTable({
  columns = [],
  isEmpty = false,
  emptyIcon: EmptyIcon,
  emptyTitle = "Không có dữ liệu",
  emptyDescription = "",
  minWidthClass = "min-w-[820px]",
  fillHeight = false,
  children,
}) {
  if (isEmpty) {
    return (
      <div className="rounded-2xl border border-light-green bg-white p-10 text-center shadow-xs">
        {EmptyIcon && (
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-pale-green text-emerald">
            <EmptyIcon className="size-6" aria-hidden="true" />
          </div>
        )}
        <h2 className="mt-3 font-heading text-xl font-bold uppercase tracking-wide text-forest">
          {emptyTitle}
        </h2>
        {emptyDescription && (
          <p className="mt-1 font-body text-sm text-ink-muted">{emptyDescription}</p>
        )}
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden border border-light-green/90 bg-[linear-gradient(to_bottom,var(--color-pale-green)_43px,var(--color-light-green)_43px,var(--color-light-green)_44px,white_44px)] shadow-xs ${
        fillHeight ? "flex max-h-full min-h-0 flex-col rounded-xl" : "rounded-2xl"
      }`}
    >
      <div
        className={`overflow-x-auto overflow-y-visible overscroll-x-none touch-pan-x lg:overflow-auto lg:touch-auto [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:mt-11 [&::-webkit-scrollbar-track]:mb-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-soft-green/70 hover:[&::-webkit-scrollbar-thumb]:bg-emerald/70 ${
          fillHeight
            ? "lg:min-h-0 lg:flex-1"
            : "lg:max-h-[calc(100vh-220px)]"
        }`}
      >
        <table className={`w-full ${minWidthClass} border-collapse text-left`}>
          <thead className="sticky top-0 z-10 bg-pale-green">
            <tr className="h-11 border-b border-light-green font-body text-xs font-bold uppercase tracking-wider text-ink-muted">
              {columns.map((col) => (
                <th key={col.key || col.label} className={col.className}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-pale-green font-body text-sm">{children}</tbody>
        </table>
      </div>

      <div className="flex shrink-0 items-center justify-center gap-1.5 border-t border-light-green/80 bg-page/75 px-3 py-1.5 font-body text-[11px] font-medium text-ink-muted lg:hidden">
        <ArrowLeftRight className="size-3 shrink-0 text-emerald" aria-hidden="true" />
        <span>Vuốt ngang bảng để xem đầy đủ cột và thao tác</span>
      </div>
    </div>
  );
}