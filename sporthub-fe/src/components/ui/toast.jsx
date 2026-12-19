import { useEffect } from "react";
import { CheckCircle2, X } from "lucide-react";

// ===== THÔNG BÁO NỔI DÙNG CHUNG (TỰ ẨN SAU 4 GIÂY) =====
export default function Toast({ message, onClose, duration = 4000 }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center gap-2.5 rounded-2xl border border-emerald/30 bg-white px-4 py-3 shadow-[0_12px_32px_rgba(14,36,31,0.18)] sm:w-auto"
    >
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-pale-green text-emerald">
        <CheckCircle2 className="size-4" />
      </span>
      <p className="font-body text-xs font-semibold text-forest sm:text-sm">
        {message}
      </p>
      <button
        type="button"
        aria-label="Đóng thông báo"
        onClick={onClose}
        className="ml-1 shrink-0 rounded-lg p-1 text-ink-muted transition-colors hover:bg-pale-green hover:text-forest cursor-pointer"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}