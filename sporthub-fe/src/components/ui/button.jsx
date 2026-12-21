import { Link } from "react-router-dom";

// ===== 1. CẤU HÌNH KIỂU & KÍCH THƯỚC NÚT DÙNG CHUNG =====
const VARIANT_CLASS = {
  primary: "bg-emerald text-white not-disabled:hover:bg-forest",
  secondary:
    "border border-light-green bg-white text-ink-muted not-disabled:hover:border-emerald not-disabled:hover:text-forest",
  danger: "bg-red-600 text-white not-disabled:hover:bg-red-700",
  dangerOutline:
    "border border-light-green bg-white text-ink-muted not-disabled:hover:border-red-300 not-disabled:hover:text-red-600",
  dangerSoft:
    "border border-red-200 bg-white text-red-600 not-disabled:hover:border-red-400 not-disabled:hover:bg-red-50 not-disabled:hover:text-red-700",
  successOutline:
    "border border-emerald/35 bg-page text-emerald not-disabled:hover:border-emerald not-disabled:hover:bg-pale-green not-disabled:hover:text-forest",
  warningOutline:
    "border border-amber-300 bg-white text-amber-700 not-disabled:hover:border-amber-500 not-disabled:hover:bg-amber-50 not-disabled:hover:text-amber-800",
  gold: "border border-champagne bg-champagne text-forest not-disabled:hover:border-gold not-disabled:hover:bg-gold",
  darkOutline: "border border-white/25 bg-white/10 text-white not-disabled:hover:bg-white/20",
};

const SIZE_CLASS = {
  xs: "h-8 rounded-lg px-3.5 text-sm",
  sm: "h-9 rounded-lg px-4 text-base",
  md: "h-10 rounded-xl px-5 text-base",
  lg: "h-11 rounded-xl px-6 text-base",
  custom: "text-base",
};

// ===== 2. COMPONENT BUTTON (HỖ TRỢ <button>, <Link to=...>, <a href=...>) =====
export default function Button({
  variant = "primary",
  size = "md",
  to,
  href,
  type = "button",
  className = "",
  children,
  ...props
}) {
  // Đổi font nút toàn app
  const baseClass = `group inline-flex items-center justify-center gap-2 font-heading font-semibold tracking-wide transition-colors duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${className}`;
  if (to) {
    return (
      <Link to={to} className={baseClass} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={baseClass} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button type={type} className={baseClass} {...props}>
      {children}
    </button>
  );
}