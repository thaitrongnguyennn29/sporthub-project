// ===== DÒNG HIỂN THỊ NHÃN – GIÁ TRỊ DÙNG CHUNG (BƯỚC 3, BƯỚC 5, HỒ SƠ) =====
export default function InfoRow({ label, value, valueClassName = "text-forest" }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <span className="shrink-0 font-body text-sm font-normal text-ink-muted">
        {label}
      </span>
      <span className={`min-w-0 text-right font-body text-sm font-semibold break-words ${valueClassName}`}>
        {value}
      </span>
    </div>
  );
}