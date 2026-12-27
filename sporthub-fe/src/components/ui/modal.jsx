import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

// ===== VỎ MODAL DÙNG CHUNG (BACKDROP, ESCAPE, KHÓA CUỘN, TÙY CHỌN HEADER) =====
export default function Modal({
  isOpen,
  onClose,
  labelledBy,
  title = "",
  description = "",
  headerExtra = null,
  closeDisabled = false,
  maxWidth = "max-w-md",
  panelClassName = "rounded-2xl border border-light-green bg-white shadow-2xl",
  onAfterClose,
  children,
}) {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isAnimating, setIsAnimating] = useState(false);
  const onAfterCloseRef = useRef(onAfterClose);

  useEffect(() => {
    onAfterCloseRef.current = onAfterClose;
  }, [onAfterClose]);

  // Đồng bộ mount/unmount mượt theo chuẩn React 19 (không gọi setState đồng bộ trong useEffect)
  if (isOpen && !isMounted) {
    setIsMounted(true);
  }
  if (!isOpen && isAnimating) {
    setIsAnimating(false);
  }

  useEffect(() => {
    if (isOpen) {
      const frameId = requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsAnimating(true));
      });

      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const handleKeyDown = (e) => {
        if (e.key === "Escape" && !closeDisabled) onClose?.();
      };
      window.addEventListener("keydown", handleKeyDown);

      return () => {
        cancelAnimationFrame(frameId);
        document.body.style.overflow = previousOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }

    if (isMounted) {
      // Chờ hiệu ứng mờ dần 250ms hoàn tất rồi mới tháo DOM và dọn state bên trong
      const timer = setTimeout(() => {
        setIsMounted(false);
        onAfterCloseRef.current?.();
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [isOpen, isMounted, closeDisabled, onClose]);

  if (!isMounted) return null;

  const handleRequestClose = () => {
    if (!closeDisabled) onClose?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4"
    >
      {/* 1. Lớp nền mờ */}
      <div
        aria-hidden="true"
        onClick={handleRequestClose}
        className={`fixed inset-0 bg-dark-emerald/65 backdrop-blur-sm transition-opacity duration-300 ease-out ${
          isAnimating ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* 2. Hộp thoại chính */}
      <div
        className={`relative z-10 my-auto w-full overflow-hidden transition-all duration-300 ease-out ${maxWidth} ${panelClassName} ${
          isAnimating
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-3"
        }`}
      >
        {title && (
          <div
            className={`flex shrink-0 ${
              description ? "items-start" : "items-center"
            } justify-between gap-3 border-b border-light-green px-5 py-3.5 sm:px-6 sm:py-4`}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id={labelledBy}
                  className="font-heading text-xl font-bold uppercase leading-tight tracking-wide text-forest"
                >
                  {title}
                </h2>
                {!description && headerExtra}
              </div>
              {description && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {headerExtra}
                  <p className="font-body text-xs text-ink-muted tabular-nums">{description}</p>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={closeDisabled}
              onClick={handleRequestClose}
              aria-label="Đóng hộp thoại"
              className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-page hover:text-forest disabled:opacity-50 cursor-pointer ${
                description ? "-mt-1" : ""
              }`}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}
        
        {children}
      </div>
    </div>
  );
}