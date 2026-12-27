import { useEffect, useRef, useState } from "react";

// ===== HOOK VÒNG ĐỜI MỞ/ĐÓNG MƯỢT (TRƯỢT/MỜ 250MS, KHÓA CUỘN NỀN, PHÍM ESCAPE) =====
export function useAnimatedPresence(
  isOpen,
  { onClose, closeDisabled = false, onAfterClose, duration = 250 } = {},
) {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isAnimating, setIsAnimating] = useState(false);
  const onCloseRef = useRef(onClose);
  const onAfterCloseRef = useRef(onAfterClose);

  useEffect(() => {
    onCloseRef.current = onClose;
    onAfterCloseRef.current = onAfterClose;
  }, [onClose, onAfterClose]);

  // Đồng bộ mount/unmount theo chuẩn React 19 (không gọi setState đồng bộ trong useEffect)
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
        if (e.key === "Escape" && !closeDisabled) {
          onCloseRef.current?.();
        }
      };
      window.addEventListener("keydown", handleKeyDown);

      return () => {
        cancelAnimationFrame(frameId);
        document.body.style.overflow = previousOverflow;
        window.removeEventListener("keydown", handleKeyDown);
      };
    }

    if (isMounted) {
      const timer = setTimeout(() => {
        setIsMounted(false);
        onAfterCloseRef.current?.();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [isOpen, isMounted, closeDisabled, duration]);

  return { isMounted, isAnimating };
}
