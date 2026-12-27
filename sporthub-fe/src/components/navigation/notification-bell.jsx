import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  BellOff,
  CalendarCheck2,
  CheckCheck,
  Clock,
  Loader2,
  MessageSquareText,
  XCircle,
} from "lucide-react";
import { useClickOutside } from "../../hooks/use-click-outside";
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../services/notification-api";

const POLL_INTERVAL_MS = 5_000;

const SUPPORT_TYPES = new Set([
  "ADMIN_SUPPORT_NEW",
  "SUPPORT_REPLIED",
  "SUPPORT_FIELD_REJECTED",
  "OWNER_FIELD_GRANTED",
]);

const EMPTY_MESSAGE_BY_TAB = {
  ALL: "Chưa có thông báo nào",
  UNREAD: "Không có thông báo chưa đọc",
  SUPPORT: "Chưa có thông báo hỗ trợ nào",
};

const DANGER_META = { Icon: XCircle, iconClass: "border-red-200 bg-red-50 text-red-600" };
const PENDING_META = { Icon: Clock, iconClass: "border-amber-200 bg-amber-50 text-amber-700" };
const POSITIVE_META = { Icon: CalendarCheck2, iconClass: "border-emerald/20 bg-pale-green text-emerald" };
const DEFAULT_META = { Icon: Bell, iconClass: "border-light-green bg-page text-forest" };

const NOTIFICATION_META = {
  BOOKING_CANCELLED: DANGER_META,
  OWNER_FIELD_HIDDEN: DANGER_META,
  SUPPORT_FIELD_REJECTED: DANGER_META,
  ADMIN_TX_ABNORMAL: { Icon: AlertTriangle, iconClass: "border-red-200 bg-red-50 text-red-600" },
  ADMIN_OWNER_PENDING: PENDING_META,
  ADMIN_FIELD_PENDING: PENDING_META,
  ADMIN_SUPPORT_NEW: { Icon: MessageSquareText, iconClass: "border-amber-200 bg-amber-50 text-amber-700" },
  SUPPORT_REPLIED: { Icon: MessageSquareText, iconClass: "border-emerald/20 bg-pale-green text-emerald" },
};

// ===== 1. ĐỊNH DẠNG GIỜ & ICON THEO LOẠI THÔNG BÁO =====
function formatNotificationTime(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `Lúc ${pad(d.getHours())}:${pad(d.getMinutes())}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

function getNotificationMeta(type) {
  if (NOTIFICATION_META[type]) return NOTIFICATION_META[type];
  if (type?.startsWith("BOOKING_") || type?.startsWith("OWNER_")) return POSITIVE_META;
  return DEFAULT_META;
}

// ===== 2. COMPONENT CHUÔNG THÔNG BÁO DÙNG CHUNG (NAVBAR & DASHBOARD) =====
export default function NotificationBell({ placement = "bottom-right" }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("ALL");
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [error, setError] = useState("");

  const containerRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useClickOutside(containerRef, () => setIsOpen(false), isOpen);

  useEffect(() => {
    let isCancelled = false;
    const refreshUnreadCount = () => {
      if (document.visibilityState === "hidden") return;
      if (containerRef.current?.offsetParent === null) return;
      getUnreadNotificationCount()
        .then((data) => {
          if (!isCancelled && typeof data?.unreadCount === "number") {
            setUnreadCount(data.unreadCount);
          }
        })
        .catch(() => {});
    };

    refreshUnreadCount();
    const timerId = setInterval(refreshUnreadCount, POLL_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshUnreadCount();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      isCancelled = true;
      clearInterval(timerId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [location.pathname]);

  const loadNotificationList = () => {
    setIsLoading(true);
    setError("");
    getNotifications()
      .then((data) => {
        setItems(Array.isArray(data?.items) ? data.items : []);
        if (typeof data?.unreadCount === "number") setUnreadCount(data.unreadCount);
      })
      .catch((err) => setError(err.message || "Không thể tải danh sách thông báo."))
      .finally(() => setIsLoading(false));
  };

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setIsOpen(true);
    loadNotificationList();
  };

  const handleSelectItem = (item) => {
    if (!item.isRead) {
      setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, isRead: true } : row)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      markNotificationRead(item.id).catch(() => {});
    }
    setIsOpen(false);
    if (item.targetUrl) navigate(item.targetUrl);
  };

  const handleMarkAllRead = () => {
    if (isMarkingAll || unreadCount === 0) return;
    setIsMarkingAll(true);
    markAllNotificationsRead()
      .then(() => {
        setItems((prev) => prev.map((row) => ({ ...row, isRead: true })));
        setUnreadCount(0);
      })
      .catch(() => setError("Không thể đánh dấu tất cả thông báo đã đọc."))
      .finally(() => setIsMarkingAll(false));
  };

  const visibleItems = items.filter((item) => {
    if (activeTab === "UNREAD") return !item.isRead;
    if (activeTab === "SUPPORT") return SUPPORT_TYPES.has(item.type);
    return true;
  });
  const tabClass = (isActive) =>
    `rounded-lg border px-2.5 py-2 sm:py-1 font-body text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
      isActive
        ? "border-forest bg-forest text-white"
        : "border-slate-300 bg-transparent text-ink-muted hover:border-emerald/30 hover:bg-pale-green hover:text-emerald"
    }`;

  // Navbar: căn gọn toàn chiều rộng trên Mobile, mở xuống bên phải trên sm+ | Sidebar Dashboard: mở sang phải trên Desktop
  const panelPositionClass =
    placement === "sidebar-right"
      ? "fixed left-3 right-3 bottom-20 origin-bottom lg:absolute lg:inset-x-auto lg:bottom-0 lg:left-full lg:ml-6 lg:w-[475px] lg:origin-bottom-left"
      : "fixed inset-x-2 top-[66px] origin-top sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[475px] sm:max-w-[calc(100vw-24px)] sm:origin-top-right";

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-label={unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : "Thông báo"}
        aria-expanded={isOpen}
        onClick={handleToggle}
        className={`relative flex size-9 items-center justify-center rounded-full border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70 ${
          isOpen
            ? "border-champagne/50 bg-white/15 text-champagne"
            : "border-white/10 bg-white/5 text-white/85 hover:bg-white/15 hover:text-champagne"
        }`}
      >
        <Bell className="size-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 font-body text-[10px] font-bold leading-none text-dark-emerald ring-2 ring-dark-emerald tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      <div
        className={`z-50 transition-all duration-150 ${panelPositionClass} ${
          isOpen ? "visible scale-100 opacity-100" : "pointer-events-none invisible scale-95 opacity-0"
        }`}
      >
        <div className="flex h-[420px] max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-light-green bg-white text-ink shadow-[0_18px_44px_rgba(14,36,31,0.24)]">
          {/* Đầu hộp cố định: 3 nút lọc + Đọc tất cả */}
          <div className="shrink-0 flex items-center justify-between gap-2 border-b border-light-green bg-pale-green/65 px-3.5 sm:px-4 py-3">
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setActiveTab("ALL")} className={tabClass(activeTab === "ALL")}>
                Tất cả
              </button>
              <button type="button" onClick={() => setActiveTab("UNREAD")} className={tabClass(activeTab === "UNREAD")}>
                Chưa đọc
              </button>
              <button type="button" onClick={() => setActiveTab("SUPPORT")} className={tabClass(activeTab === "SUPPORT")}>
                Hỗ trợ
              </button>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={isMarkingAll}
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-2 sm:py-1 font-body text-xs font-semibold whitespace-nowrap text-emerald transition-colors hover:bg-pale-green hover:text-forest disabled:opacity-50 cursor-pointer"
              >
                <CheckCheck className="size-3.5" aria-hidden="true" />
                <span>Đọc tất cả</span>
              </button>
            )}
          </div>

          {/* Vùng danh sách cuộn nội bộ */}
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-pale-green [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-soft-green/70 hover:[&::-webkit-scrollbar-thumb]:bg-emerald/70">
            {isLoading ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-ink-muted">
                <Loader2 className="size-5 animate-spin text-emerald" aria-hidden="true" />
                <span className="font-body text-xs font-medium">Đang tải thông báo...</span>
              </div>
            ) : error ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <p className="font-body text-xs font-medium text-red-600">{error}</p>
                <button
                  type="button"
                  onClick={loadNotificationList}
                  className="mt-2.5 rounded-lg border border-light-green bg-page px-3 py-1.5 font-body text-xs font-semibold text-forest hover:border-emerald hover:bg-pale-green cursor-pointer"
                >
                  Thử tải lại
                </button>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
                <span className="flex size-11 items-center justify-center rounded-full bg-pale-green text-emerald">
                  <BellOff className="size-5" aria-hidden="true" />
                </span>
                <p className="font-body text-sm font-semibold text-forest">
                  {EMPTY_MESSAGE_BY_TAB[activeTab] || EMPTY_MESSAGE_BY_TAB.ALL}
                </p>
              </div>
            ) : (
              visibleItems.map((item) => {
                const { Icon, iconClass } = getNotificationMeta(item.type);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectItem(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer ${
                      item.isRead ? "bg-white hover:bg-page" : "bg-pale-green/55 hover:bg-pale-green"
                    }`}
                  >
                    <span className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border ${iconClass}`}>
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className={`font-body text-xs leading-snug ${item.isRead ? "font-semibold text-ink" : "font-bold text-forest"}`}>
                          {item.title}
                        </span>
                        {!item.isRead && <span aria-hidden="true" className="mt-1 size-2 shrink-0 rounded-full bg-emerald" />}
                      </span>
                      <span className="mt-1 block font-body text-xs leading-relaxed text-ink-muted">{item.message}</span>
                      <span className="mt-1.5 block font-body text-[11px] font-medium text-ink-muted/80 tabular-nums">
                        {formatNotificationTime(item.createdAt)}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}