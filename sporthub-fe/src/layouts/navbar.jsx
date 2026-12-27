import { useRef, useState } from "react";
import { ArrowRight, ChevronRight, Menu, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import AuthModal from "../components/auth/auth-modal";
import UserMenu from "../components/navigation/user-menu";
import Button from "../components/ui/button";
import { useAuth } from "../hooks/use-auth";
import { useClickOutside } from "../hooks/use-click-outside";

const NAV_LINKS = [
  { to: "/home", label: "Trang chủ" },
  { to: "/home#guide", label: "Hướng dẫn" },
  { to: "/home#about", label: "Về SportHUB" },
  { to: "/home#contact", label: "Liên hệ" },
];

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navRef = useRef(null);
  const location = useLocation();
  const {
    user,
    logout,
    isAuthModalOpen,
    openAuthModal,
    closeAuthModal,
    authNotice,
    isLoggingOut,
  } = useAuth();

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  // Tự đóng menu Mobile khi bấm/chạm ra ngoài vùng thanh điều hướng hoặc nhấn Escape
  useClickOutside(navRef, closeMobileMenu, isMobileMenuOpen);

  const handleNavClick = (targetPath) => {
    closeMobileMenu();
    if (targetPath === "/home" && location.pathname === "/home" && !location.hash) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-40 lg:pt-4 lg:px-6">
        {/* Lớp nền mờ riêng cho Mobile (không đặt backdrop-blur trực tiếp lên <nav> để tránh khóa tọa độ fixed bên trong) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 border-b border-white/15 bg-dark-emerald/95 shadow-lg backdrop-blur-md lg:hidden"
        />

        <div ref={navRef} className="max-w-7xl mx-auto">
          {/* ===== 1. THANH ĐIỀU HƯỚNG CHÍNH (MOBILE SÁT MÉP TRÊN, DESKTOP NỔI BO GÓC) ===== */}
          <div className="flex justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] items-center h-[54px] lg:h-[52px] px-4 sm:px-6 lg:bg-dark-emerald/92 lg:backdrop-blur-md lg:rounded-xl lg:shadow-lg lg:border lg:border-white/15">
            {/* 1.1. Khối Logo */}
            <Link
              to="/home"
              onClick={() => handleNavClick("/home")}
              className="flex justify-start items-center gap-3 cursor-pointer"
            >
              <span className="font-logo text-2xl bg-linear-to-r from-gold to-champagne text-transparent bg-clip-text">
                SPORTHUB
              </span>
            </Link>

            {/* 1.2. Khối Menu giữa (Desktop) */}
            <div className="hidden lg:flex justify-center items-center gap-2 font-heading text-white text-base tracking-wide font-medium">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => handleNavClick(item.to)}
                  className="px-4 py-1.5 rounded-lg hover:bg-white/10 hover:text-gold transition-colors duration-200"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            {/* 1.3. Khối Nút thao tác (Đăng nhập / Tài khoản & Nút Menu Mobile) */}
            <div className="flex justify-end items-center gap-2">
              {user ? (
                <div onPointerDownCapture={closeMobileMenu}>
                  <UserMenu user={user} onLogout={logout} isLoggingOut={isLoggingOut} />
                </div>
              ) : (
                <Button
                  variant="gold"
                  size="xs"
                  onClick={() => {
                    closeMobileMenu();
                    openAuthModal();
                  }}
                  className="gap-1.5 rounded-xl sm:px-4"
                >
                  <span>Đăng nhập</span>
                  <span className="relative w-3.5 h-3.5 overflow-hidden flex items-center justify-center">
                    <ArrowRight
                      aria-hidden="true"
                      className="w-3.5 h-3.5 stroke-[2.5] absolute inset-0 transition-transform duration-300 ease-in-out group-hover:translate-x-[150%]"
                    />
                    <ArrowRight
                      aria-hidden="true"
                      className="w-3.5 h-3.5 stroke-[2.5] absolute inset-0 -translate-x-[150%] transition-transform duration-300 ease-in-out group-hover:translate-x-0"
                    />
                  </span>
                </Button>
              )}

              {/* Nút mở/đóng menu trên Mobile */}
              <button
                type="button"
                aria-label={isMobileMenuOpen ? "Đóng menu" : "Mở menu"}
                aria-expanded={isMobileMenuOpen}
                aria-controls="menu-mobile"
                onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                className="lg:hidden flex size-9 items-center justify-center rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-white hover:text-champagne transition-colors duration-200 cursor-pointer"
              >
                {isMobileMenuOpen ? (
                  <X className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Menu className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* ===== 2. MENU DROPDOWN MOBILE (MƯỢT, CÓ CLICK-OUTSIDE) ===== */}
          <div
            id="menu-mobile"
            aria-hidden={!isMobileMenuOpen}
            className={`lg:hidden grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
              isMobileMenuOpen
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              <div className="px-4 pb-3 pt-1 sm:px-6">
                <div className="p-2.5 rounded-xl border border-white/15 bg-forest/70 grid grid-cols-1 sm:grid-cols-2 gap-2 font-heading text-lg font-medium text-white">
                  {NAV_LINKS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      tabIndex={isMobileMenuOpen ? 0 : -1}
                      onClick={() => handleNavClick(item.to)}
                      className="group flex items-center justify-between px-4 h-11 rounded-lg bg-white/5 hover:bg-white/10 hover:text-champagne transition-colors duration-200"
                    >
                      <span>{item.label}</span>
                      <ChevronRight
                        aria-hidden="true"
                        className="w-4 h-4 text-light-green/50 group-hover:text-champagne group-hover:translate-x-0.5 transition-transform"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* ===== 3. HỘP THOẠI XÁC THỰC (TÁCH NGOÀI <nav> ĐỂ PHỦ TRỌN VIEWPORT) ===== */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={closeAuthModal}
        notice={authNotice}
      />
    </>
  );
}