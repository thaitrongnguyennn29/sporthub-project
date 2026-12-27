import { useRef, useState } from "react";
import {
  Home,
  LogOut,
  Menu,
  MoreVertical,
  User,
  X,
  Loader2,
} from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/use-auth";
import { useAnimatedPresence } from "../hooks/use-animated-presence";
import { useClickOutside } from "../hooks/use-click-outside";
import { getInitials } from "../utils/text-utils";
import NotificationBell from "../components/navigation/notification-bell";

// ===== 1. AVATAR VUÔNG BO GÓC DÙNG CHUNG CHO THẺ & MENU =====
function SidebarAvatar({ name }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-champagne/40 bg-emerald font-heading text-sm font-bold tracking-wider text-champagne">
      {getInitials(name, "AD")}
    </span>
  );
}

// ===== 2. LAYOUT SIDEBAR DÙNG CHUNG (ADMIN & CHỦ SÂN) =====
export default function DashboardLayout({
  brandSubtitle,
  sectionLabel = "Điều hướng",
  navItems = [],
  sidebarTopSlot = null,
}) {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const { user, logout, isLoggingOut } = useAuth();

  const closeAccountMenu = () => {
    if (!isLoggingOut) setIsAccountOpen(false);
  };

  const closeAllMenus = () => {
    if (isLoggingOut) return;
    setIsAccountOpen(false);
    setIsMobileOpen(false);
  };

  // Tự đóng menu tài khoản khi click ra ngoài hoặc nhấn Escape
  useClickOutside(
    accountMenuRef,
    closeAccountMenu,
    isAccountOpen && !isLoggingOut,
  );

  // Vòng đời trượt mở/đóng mượt 250ms cho Drawer Mobile (dùng chung hook với Modal)
  const { isMounted: isDrawerMounted, isAnimating: isDrawerAnimating } =
    useAnimatedPresence(isMobileOpen, {
      onClose: closeAllMenus,
      closeDisabled: isLoggingOut,
    });

  const displayName = user?.fullName || "Quản trị viên";
  const usernameLabel = user?.username ? `@${user.username}` : "";

  // Class dùng chung cho các dòng trong menu tài khoản
  const menuItemClass =
    "flex h-10 w-full items-center gap-3 rounded-xl px-3 font-body text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald cursor-pointer";

  const sidebarContent = (
    <div className="flex h-full flex-col bg-dark-emerald text-white">
      {/* ===== 2.1. KHỐI LOGO ===== */}
      <div className="flex h-20 shrink-0 items-center gap-2 border-b border-white/10 px-3">
        <Link
          to="/home"
          onClick={closeAllMenus}
          className="flex flex-1 min-w-0 items-center rounded-xl px-3 py-1.5 transition-colors hover:bg-white/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70"
        >
          <span className="flex min-w-0 flex-col">
            <span className="font-logo pr-1 text-[28px] lg:text-[32px] leading-none tracking-wide bg-linear-to-r from-gold to-champagne text-transparent bg-clip-text">
              SPORTHUB
            </span>
            <span className="mt-1 truncate font-body text-[11px] font-semibold uppercase tracking-[0.14em] text-soft-green">
              {brandSubtitle}
            </span>
          </span>
        </Link>

        <button
          type="button"
          onClick={closeAllMenus}
          aria-label="Đóng thanh điều hướng"
          className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70 lg:hidden cursor-pointer"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* ===== 2.1B. KHỐI TÙY CHỌN TRÊN CÙNG SIDEBAR (VD: BỘ CHUYỂN CƠ SỞ CHỦ SÂN) ===== */}
      {sidebarTopSlot && (
        <div className="shrink-0 border-b border-white/10 px-3 py-3">
          {sidebarTopSlot}
        </div>
      )}

      {/* ===== 2.2. DANH SÁCH MỤC ĐIỀU HƯỚNG (MỖI MỤC CAO 40PX) ===== */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="flex h-8 items-center px-3 font-body text-[11px] font-bold uppercase tracking-widest text-soft-green/70">
          {sectionLabel}
        </p>

        <nav aria-label={brandSubtitle} className="mt-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={closeAllMenus}
                className={({ isActive }) =>
                  `relative flex h-10 items-center gap-3 rounded-xl px-1 font-heading text-base font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70 ${
                    isActive
                      ? "bg-white/10 text-champagne"
                      : "text-white/75 hover:bg-white/5 hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Vạch vàng bên trái đánh dấu mục đang chọn */}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gold"
                      />
                    )}

                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        isActive
                          ? "bg-gold/20 text-champagne"
                          : "text-soft-green"
                      }`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* ===== 2.3. THẺ TÀI KHOẢN + CHUÔNG THÔNG BÁO ===== */}
      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="flex items-center gap-1.5">
          <div ref={accountMenuRef} className="relative min-w-0 flex-1">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={isAccountOpen}
              aria-label="Mở menu tài khoản"
              onClick={() => {
                if (!isLoggingOut) setIsAccountOpen((prev) => !prev);
              }}
              className={`flex h-14 w-full items-center gap-2.5 rounded-xl px-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70 cursor-pointer ${
                isAccountOpen ? "bg-white/10" : "hover:bg-white/5"
              }`}
            >
              <SidebarAvatar name={displayName} />

              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="truncate font-body text-sm font-bold text-white">
                  {displayName}
                </span>
                {usernameLabel && (
                  <span className="mt-0.5 truncate font-body text-xs text-soft-green">
                    {usernameLabel}
                  </span>
                )}
              </span>

              <MoreVertical
                className="size-4 shrink-0 text-white/60"
                aria-hidden="true"
              />
            </button>

            {/* Mobile: bật lên trên thẻ | Desktop: bật sang phải sidebar, tránh đè chuông */}
            <div
              role="menu"
              className={`absolute inset-x-0 bottom-full z-50 mb-2 origin-bottom transition-all duration-150 lg:inset-x-auto lg:bottom-0 lg:left-full lg:mb-0 lg:ml-16 lg:w-max lg:min-w-[200px] lg:max-w-[260px] lg:origin-bottom-left ${
                isAccountOpen
                  ? "visible scale-100 opacity-100"
                  : "pointer-events-none invisible scale-95 opacity-0"
              }`}
            >
              <div className="overflow-hidden rounded-2xl border border-emerald/25 bg-pale-green text-ink shadow-[0_16px_40px_rgba(14,36,31,0.28)] divide-y divide-emerald/15">
                {/* Dòng 1: Thông tin người dùng */}
                <div className="flex items-center gap-3 bg-mint/45 px-3 py-3">
                  <SidebarAvatar name={displayName} />
                  <div className="min-w-0 leading-tight">
                    <p className="truncate font-body text-sm font-bold text-forest">
                      {displayName}
                    </p>
                    {usernameLabel && (
                      <p className="mt-0.5 truncate font-body text-xs text-emerald">
                        {usernameLabel}
                      </p>
                    )}
                  </div>
                </div>

                {/* Dòng 2: Các liên kết */}
                <div className="space-y-0.5 p-1.5">
                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={closeAllMenus}
                    className={`${menuItemClass} text-ink hover:bg-mint/60 hover:text-forest`}
                  >
                    <User
                      className="size-4 shrink-0 text-emerald"
                      aria-hidden="true"
                    />
                    <span>Thông tin tài khoản</span>
                  </Link>

                  <Link
                    to="/home"
                    role="menuitem"
                    onClick={closeAllMenus}
                    className={`${menuItemClass} text-ink hover:bg-mint/60 hover:text-forest`}
                  >
                    <Home
                      className="size-4 shrink-0 text-emerald"
                      aria-hidden="true"
                    />
                    <span>Về trang chủ</span>
                  </Link>
                </div>

                {/* Dòng 3: Đăng xuất */}
                <div className="p-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isLoggingOut}
                    onClick={logout}
                    className={`${menuItemClass} text-red-600 ${
                      isLoggingOut
                        ? "bg-red-50 cursor-not-allowed pointer-events-none"
                        : "hover:bg-red-50"
                    }`}
                  >
                    {isLoggingOut ? (
                      <>
                        <Loader2
                          className="size-4 shrink-0 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Đang đăng xuất...</span>
                      </>
                    ) : (
                      <>
                        <LogOut className="size-4 shrink-0" aria-hidden="true" />
                        <span>Đăng xuất</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Nút chuông thông báo ở chân Sidebar (chỉ hiện Desktop; Mobile đặt lên góc phải Topbar để trải tràn ngang) */}
          <div className="hidden lg:block">
            <NotificationBell placement="sidebar-right" />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-page">
      {/* Sidebar cố định trên Desktop (z-40 để menu tài khoản & chuông đè lên nội dung bên phải) */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:z-40 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Drawer trên Mobile (trượt mượt từ trái + mờ nền 250ms) */}
      {isDrawerMounted && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Đóng thanh điều hướng"
            className={`fixed inset-0 bg-dark-emerald/60 backdrop-blur-xs transition-opacity duration-250 ease-out ${
              isDrawerAnimating ? "opacity-100" : "opacity-0"
            }`}
            onClick={closeAllMenus}
          />
          <aside
            className={`relative z-10 w-64 max-w-[80vw] shadow-2xl transition-transform duration-250 ease-out ${
              isDrawerAnimating ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Vùng nội dung bên phải */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar chỉ hiện trên màn hình nhỏ (< lg) */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-dark-emerald px-4 text-white lg:hidden">
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            aria-label="Mở thanh điều hướng"
            className="flex size-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/15 cursor-pointer"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>

          <span className="font-logo text-xl bg-linear-to-r from-gold to-champagne text-transparent bg-clip-text">
            SPORTHUB
          </span>

          <NotificationBell />
        </header>

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}