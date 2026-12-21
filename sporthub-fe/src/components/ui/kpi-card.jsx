import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

// ===== THẺ KPI DÙNG CHUNG CHO KHU VỰC QUẢN TRỊ & CHỦ SÂN =====
export default function KpiCard({ title, value, subtitle, icon: Icon, accentClass, to }) {
  const cardContent = (
    <div className="group flex h-full flex-col justify-between rounded-2xl border border-light-green/90 bg-white p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald/35 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-body text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {title}
          </p>
          <p className="mt-1.5 font-heading text-3xl font-bold tracking-tight text-forest tabular-nums">
            {value}
          </p>
        </div>

        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${accentClass}`}
        >
          <Icon className="size-5" aria-hidden="true" />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-pale-green pt-2.5">
        <p className="font-body text-xs text-ink-muted">{subtitle}</p>
        {to && (
          <ArrowRight
            aria-hidden="true"
            className="size-4 shrink-0 text-emerald/60 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-emerald"
          />
        )}
      </div>
    </div>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald"
      >
        {cardContent}
      </Link>
    );
  }

  return cardContent;
}