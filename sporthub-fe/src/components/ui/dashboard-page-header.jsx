// ===== TIÊU ĐỀ TRANG DÙNG CHUNG CHO KHU VỰC QUẢN TRỊ & CHỦ SÂN =====
export default function DashboardPageHeader({ title, description, actions = null }) {
  return (
    <div className="border-b border-light-green bg-white/95 backdrop-blur-xs lg:sticky lg:top-0 lg:z-20 lg:h-20">
      <div className="mx-auto flex h-full w-full max-w-[1600px] flex-col justify-center gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 lg:py-0">
        <div>
          <h1 className="font-heading text-2xl font-bold uppercase tracking-wide text-forest leading-tight sm:text-[26px]">
            {title}
          </h1>
          {description && (
            <p className="mt-0.5 font-body text-xs text-ink-muted sm:text-sm">
              {description}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex w-full flex-wrap items-center justify-between gap-2.5 sm:w-auto sm:justify-end sm:gap-3">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}