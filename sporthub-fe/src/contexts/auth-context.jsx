import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AUTH_TOKEN_KEY } from "../services/api-client";
import { loginUser, getCurrentUser } from "../services/auth-api";
import { AuthContext } from "../hooks/use-auth";

const JWT_PATTERN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(AUTH_TOKEN_KEY));
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem(AUTH_TOKEN_KEY)));
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const logoutTimerRef = useRef(null);
  const pendingRedirectRef = useRef(null);
  const navigate = useNavigate();

  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const clearSession = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Tự xử lý khi JWT hết hạn giữa phiên làm việc (API có Bearer token trả về 401)
  useEffect(() => {
    const handleUnauthorized = () => {
      if (!userRef.current) return;
      userRef.current = null;
      const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      clearSession();
      pendingRedirectRef.current = currentPath;
      setAuthNotice("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
      setIsAuthModalOpen(true);
      const isProtectedPath =
        window.location.pathname === "/my-bookings" ||
        window.location.pathname === "/profile" ||
        window.location.pathname.startsWith("/admin") ||
        window.location.pathname.startsWith("/owner");
      if (isProtectedPath) {
        navigate("/home", { replace: true });
      }
    };

    window.addEventListener("sporthub:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("sporthub:unauthorized", handleUnauthorized);
  }, [clearSession, navigate]);

  // Dọn timer nếu AuthProvider bị unmount giữa chừng
  useEffect(() => {
    return () => {
      if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    };
  }, []);

  // Hàm đăng xuất dùng chung toàn app (kèm hiệu ứng chờ 1000ms và đẩy về /home)
  const logout = useCallback(() => {
    if (logoutTimerRef.current) return;
    setIsLoggingOut(true);

    logoutTimerRef.current = setTimeout(() => {
      logoutTimerRef.current = null;
      pendingRedirectRef.current = null;
      clearSession();
      navigate("/home", { replace: true });
      setAuthNotice("");
      setIsLoggingOut(false);
    }, 1000);
  }, [clearSession, navigate]);

  // Tự động khôi phục phiên đăng nhập 1 lần khi F5 hoặc mở lại trình duyệt
  useEffect(() => {
    const savedToken = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!savedToken) return;

    let isCancelled = false;

    getCurrentUser(savedToken)
      .then((userData) => {
        if (isCancelled) return;
        if (userData) {
          setUser(userData);
        } else {
          clearSession();
        }
      })
      .catch(() => {
        if (!isCancelled) clearSession();
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [clearSession]);

  const login = async (account, password) => {
    const result = await loginUser({ account, password });
    const safeToken = typeof result?.token === "string" ? result.token.trim() : "";
    if (!JWT_PATTERN.test(safeToken)) {
      throw new Error("Phản hồi đăng nhập không hợp lệ.");
    }

    localStorage.setItem(AUTH_TOKEN_KEY, safeToken);
    setToken(safeToken);
    setUser(result.user);
    setAuthNotice("");

    const targetPath = pendingRedirectRef.current;
    pendingRedirectRef.current = null;
    setIsAuthModalOpen(false);
    if (targetPath) {
      navigate(targetPath, { replace: true });
    }
    return result;
  };

  // Kiểm tra typeof === "string" để tránh nhận nhầm event click khi gắn trực tiếp onClick={openAuthModal}
  const openAuthModal = useCallback((redirectTo) => {
    if (typeof redirectTo === "string" && redirectTo.startsWith("/")) {
      pendingRedirectRef.current = redirectTo;
      setAuthNotice("Vui lòng đăng nhập để tiếp tục.");
    } else {
      pendingRedirectRef.current = null;
      setAuthNotice("");
    }
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    pendingRedirectRef.current = null;
    setAuthNotice("");
    setIsAuthModalOpen(false);
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        logout,
        isLoggingOut,
        isAuthModalOpen,
        authNotice,
        openAuthModal,
        closeAuthModal,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}