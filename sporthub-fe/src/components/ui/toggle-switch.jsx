// ===== NÚT GẠT BẬT / TẮT DÙNG CHUNG (CHUẨN ARIA SWITCH) =====
export default function ToggleSwitch({
  checked = false,
  disabled = false,
  ariaLabel,
  onChange,
  className = "",
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange?.(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald/35 ${
        disabled
          ? "cursor-not-allowed bg-slate-200"
          : checked
            ? "cursor-pointer bg-emerald"
            : "cursor-pointer bg-slate-300"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`size-4 rounded-full bg-white shadow-xs transition-transform ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}