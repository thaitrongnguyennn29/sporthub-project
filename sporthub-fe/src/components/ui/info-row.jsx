// ===== DÒNG HIỂN THỊ NHÃN – GIÁ TRỊ DÙNG CHUNG (BƯỚC 3, BƯỚC 5, HỒ SƠ) =====
export default function InfoRow({ label, value, valueClassName = "text-forest" }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
      <span className="shrink-0 font-body text-sm font-normal text-ink-muted">
        {label}
      </span>
      <span className={`font-body text-sm font-semibold sm:text-right ${valueClassName}`}>
        {value}
      </span>
    </div>
  );
}