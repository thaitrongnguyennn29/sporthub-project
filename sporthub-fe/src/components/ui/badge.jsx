// ===== 1. BẢNG MÀU NHÃN DÙNG CHUNG TOÀN HỆ THỐNG =====
const TONE_CLASS = {
  success: {
    badge: "border-emerald/25 bg-pale-green text-emerald",
    dot: "bg-emerald",
  },
  warning: {
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
  },
  danger: {
    badge: "border-red-200 bg-red-50 text-red-700",
    dot: "bg-red-500",
  },
  info: {
    badge: "border-sky-200 bg-sky-50 text-sky-700",
    dot: "bg-sky-500",
  },
  gold: {
    badge: "border-champagne bg-amber-50 text-amber-800",
    dot: "bg-gold",
  },
  forest: {
    badge: "border-light-green bg-pale-green text-forest",
    dot: "bg-forest",
  },
  brand: {
    badge: "border-emerald bg-emerald text-champagne",
    dot: "bg-champagne",
  },
  neutral: {
    badge: "border-slate-200 bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
  },
};

const SHAPE_CLASS = {
  pill: "rounded-full",
  rounded: "rounded-lg",
};

const SIZE_CLASS = {
  xs: "h-5 px-2 text-[11px]",
  sm: "h-6 px-2.5 text-xs",
  md: "h-7 px-3 text-xs",
};

// ===== 2. COMPONENT BADGE DÙNG CHUNG  =====
export default function Badge({
  tone = "neutral",
  dot = false,
  shape = "pill",
  size = "sm",
  className = "",
  children,
}) {
  const styles = TONE_CLASS[tone] || TONE_CLASS.neutral;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border font-body font-semibold leading-none ${SHAPE_CLASS[shape] || SHAPE_CLASS.pill} ${SIZE_CLASS[size] || SIZE_CLASS.sm} ${styles.badge} ${className}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`size-1.5 shrink-0 rounded-full ${styles.dot}`}
        />
      )}
      <span>{children}</span>
    </span>
  );
}