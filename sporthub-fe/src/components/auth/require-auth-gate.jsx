import { useEffect, useRef } from "react";
import { Loader2, ShieldAlert } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/use-auth";
import Button from "../ui/button";

// ===== CỔNG BẢO VỆ ROUTE CẦN ĐĂNG NHẬP & PHÂN QUYỀN THEO VAI TRÒ (RBAC) =====
export default function RequireAuthGate({ allowedRoles, children }) {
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

  // Đã đăng nhập nhưng sai vai trò (vd: PLAYER gõ thẳng /admin hoặc /owner)
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-pale-green px-4 pt-28 pb-16">
        <div className="w-full max-w-md rounded-2xl border border-light-green bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <ShieldAlert className="size-6" />
          </div>
          <h1 className="mt-4 font-heading text-2xl font-bold uppercase tracking-wide text-forest">
            Không có quyền truy cập
          </h1>
          <p className="mt-2 font-body text-sm leading-relaxed text-ink-muted">
            Tài khoản của bạn không có quyền truy cập vào khu vực này.
          </p>
          <Button variant="primary" size="md" to="/home" className="mt-6">
            Về trang chủ
          </Button>
        </div>
      </div>
    );
  }

  return children;
}