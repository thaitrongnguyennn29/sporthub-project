import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AUTH_TOKEN_KEY } from "../services/api-client";
import { loginUser, getCurrentUser } from "../services/auth-api";
import { AuthContext } from "../hooks/use-auth";

const JWT_PATTERN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

function isProtectedRoute(pathname) {
  return (
    pathname === "/my-bookings" ||
    pathname === "/profile" ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/owner")
  );
}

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

  const handleSessionExpired = useCallback(
    (message) => {
      if (!userRef.current) return;
      userRef.current = null;
      const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      clearSession();
      pendingRedirectRef.current = currentPath;
      setAuthNotice(message);
      setIsAuthModalOpen(true);
      if (isProtectedRoute(window.location.pathname)) {
        navigate("/home", { replace: true });
      }
    },
    [clearSession, navigate]
  );

  // Tự xử lý khi JWT hết hạn giữa phiên làm việc (API trả về 401)
  useEffect(() => {
    const handleUnauthorized = () => {
      handleSessionExpired("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.");
    };

    window.addEventListener("sporthub:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("sporthub:unauthorized", handleUnauthorized);
  }, [handleSessionExpired]);

  // Đồng bộ trạng thái đăng xuất / đổi tài khoản tức thì giữa các tab trình duyệt
  useEffect(() => {
    let isCancelled = false;

    const handleStorageSync = (event) => {
      if (event.key !== null && event.key !== AUTH_TOKEN_KEY) return;

      const nextToken = event.newValue ? event.newValue.trim() : "";

      // Trường hợp tab khác vừa đăng xuất -> kết thúc phiên ở tab này ngay
      if (!nextToken) {
        handleSessionExpired("Phiên đăng nhập đã kết thúc, vui lòng đăng nhập lại.");
        return;
      }

      // Trường hợp tab khác đăng nhập tài khoản mới -> tải lại hồ sơ đồng bộ
      if (!JWT_PATTERN.test(nextToken)) {
        clearSession();
        return;
      }

      setToken(nextToken);
      getCurrentUser(nextToken)
        .then((userData) => {
          if (isCancelled) return;
          if (userData) {
            setUser(userData);
            setAuthNotice("");
            pendingRedirectRef.current = null;
            setIsAuthModalOpen(false);
          } else {
            clearSession();
          }
        })
        .catch(() => {
          if (!isCancelled) clearSession();
        });
    };

    window.addEventListener("storage", handleStorageSync);
    return () => {
      isCancelled = true;
      window.removeEventListener("storage", handleStorageSync);
    };
  }, [clearSession, handleSessionExpired]);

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