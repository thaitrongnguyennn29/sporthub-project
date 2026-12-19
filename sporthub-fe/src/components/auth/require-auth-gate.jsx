import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/use-auth";

// ===== CỔNG BẢO VỆ ROUTE CẦN ĐĂNG NHẬP (ÁP DỤNG CHUNG TOÀN APP) =====
export default function RequireAuthGate({ children }) {
  const { user, isLoading, openAuthModal } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const wasLoggedInRef = useRef(false);

  useEffect(() => {
    if (isLoading) return;

    if (user) {
      wasLoggedInRef.current = true;
      return;
    }

    // Chưa đăng nhập mà vào trực tiếp URL cần quyền -> đẩy về /home, bật modal và nhớ trang đích
    if (!wasLoggedInRef.current) {
      const targetPath = `${location.pathname}${location.search}${location.hash}`;
      navigate("/home", { replace: true });
      openAuthModal(targetPath);
    }
  }, [
    isLoading,
    user,
    location.pathname,
    location.search,
    location.hash,
    navigate,
    openAuthModal,
  ]);

  if (isLoading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center bg-pale-green px-4 pt-24">
        <div className="flex items-center gap-2.5 font-body text-sm text-ink-muted">
          <Loader2 className="size-5 animate-spin text-emerald" />
          <span>Đang kiểm tra phiên đăng nhập...</span>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return children;
}