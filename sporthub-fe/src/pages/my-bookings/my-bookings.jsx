import { useEffect, useState } from "react";
import { AlertCircle, CalendarX2, Loader2, RotateCcw } from "lucide-react";
import Breadcrumb from "../../components/ui/breadcrumb";
import Button from "../../components/ui/button";
import ConfirmModal from "../../components/ui/confirm-modal";
import RequireAuthGate from "../../components/auth/require-auth-gate";
import { cancelBooking, getMyBookings } from "../../services/booking-api";
import { formatWeekdayAndDate } from "../../utils/datetime-utils";
import BookingHistoryCard from "./components/booking-history-card";

const STATUS_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ thanh toán" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "CLOSED", label: "Đã hủy / Hết hạn" },
];

function matchesTab(booking, tabKey) {
  if (tabKey === "ALL") return true;
  if (tabKey === "CLOSED") {
    return booking.status === "CANCELLED" || booking.status === "EXPIRED";
  }
  return booking.status === tabKey;
}

// ===== 1. TRANG LỊCH SỬ ĐẶT SÂN (/my-bookings) =====
export default function MyBookingsPage() {
  return (
    <RequireAuthGate>
      <MyBookingsContent />
    </RequireAuthGate>
  );
}

// ===== 2. DANH SÁCH ĐƠN ĐÃ ĐẶT =====
function MyBookingsContent() {
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  useEffect(() => {
    let isCancelled = false;

    async function fetchMyBookings() {
      try {
        const data = await getMyBookings();
        if (!isCancelled) {
          setBookings(Array.isArray(data) ? data : []);
          setErrorMessage("");
        }
      } catch (err) {
        if (!isCancelled) {
          setErrorMessage(err.message || "Không thể tải lịch sử đặt sân.");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchMyBookings();
    return () => {
      isCancelled = true;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setIsLoading(true);
    setErrorMessage("");
    setReloadKey((prev) => prev + 1);
  };

  const handleOpenCancelModal = (booking) => {
    setCancelTarget(booking);
    setCancelError("");
    setIsCancelModalOpen(true);
  };

  const handleCloseCancelModal = () => {
    if (isCancelling) return;
    setIsCancelModalOpen(false);
  };

  const handleAfterCloseCancelModal = () => {
    setCancelTarget(null);
    setCancelError("");
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || isCancelling) return;
    setIsCancelling(true);
    setCancelError("");
    try {
      const updated = await cancelBooking(cancelTarget.bookingCode);
      setBookings((prev) =>
        prev.map((item) =>
          item.bookingCode === cancelTarget.bookingCode
            ? { ...item, status: updated.status || "CANCELLED", expiresAt: null }
            : item
        )
      );
      setIsCancelModalOpen(false);
    } catch (err) {
      setCancelError(err.message || "Không thể hủy đơn đặt sân này.");
    } finally {
      setIsCancelling(false);
    }
  };

  const filteredBookings = bookings.filter((item) => matchesTab(item, activeTab));
  const tabCounts = { ALL: bookings.length, PENDING: 0, CONFIRMED: 0, CLOSED: 0 };
  for (const item of bookings) {
    if (item.status === "PENDING") tabCounts.PENDING += 1;
    else if (item.status === "CONFIRMED") tabCounts.CONFIRMED += 1;
    else if (item.status === "CANCELLED" || item.status === "EXPIRED") tabCounts.CLOSED += 1;
  }

  return (
    <div className="min-h-screen bg-pale-green pb-16">
      {/* 2.1. Header đồng bộ hệ màu xanh rừng */}
      <section className="bg-linear-to-br from-forest to-emerald pt-24 pb-7 shadow-[0_8px_24px_rgba(14,36,31,0.14)] sm:pb-9">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Breadcrumb
            items={[
              { label: "Trang chủ", to: "/home" },
              { label: "Lịch sử đặt sân" },
            ]}
          />

          <div className="mt-4 flex flex-col gap-2 sm:mt-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-heading text-2xl font-bold uppercase tracking-wide text-white sm:text-4xl">
                Lịch sử <span className="text-champagne">đặt sân</span>
              </h1>
              <p className="mt-1 font-body text-xs text-light-green sm:text-sm">
                Theo dõi các đơn đã đặt, xem phiếu xác nhận hoặc thanh toán tiếp đơn đang giữ chỗ.
              </p>
            </div>

            <Button variant="gold" size="sm" to="/fields">
              Đặt sân mới
            </Button>
          </div>
        </div>
      </section>

      {/* 2.2. Thân trang: Tab lọc + danh sách đơn */}
      <section className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 sm:pt-8">
        <div
          role="tablist"
          aria-label="Lọc đơn đặt sân theo trạng thái"
          className="mb-5 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {STATUS_TABS.map((tab) => {
            const count = tabCounts[tab.key] || 0;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={(e) => {
                  setActiveTab(tab.key);
                  e.currentTarget.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                    inline: "center",
                  });
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 py-2 font-body text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                  isActive
                    ? "border-emerald bg-emerald text-white"
                    : "border-light-green bg-white text-ink-muted hover:border-emerald hover:text-forest"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    isActive ? "bg-white/20 text-white" : "bg-pale-green text-forest"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {isLoading && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-light-green bg-white py-16">
            <Loader2 className="size-7 animate-spin text-emerald" />
            <p className="mt-3 font-body text-sm text-ink-muted">
              Đang tải danh sách đơn đặt sân...
            </p>
          </div>
        )}

        {!isLoading && errorMessage && (
          <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
            <AlertCircle className="mx-auto size-8 text-red-500" />
            <p className="mt-2 font-body text-sm font-medium text-red-700">
              {errorMessage}
            </p>
            <Button variant="secondary" size="sm" onClick={handleRetry} className="mt-4">
              <RotateCcw className="size-4" />
              <span>Thử lại</span>
            </Button>
          </div>
        )}

        {!isLoading && !errorMessage && filteredBookings.length === 0 && (
          <div className="rounded-2xl border border-light-green bg-white px-6 py-14 text-center">
            <CalendarX2 className="mx-auto size-10 text-muted-emerald" />
            <h2 className="mt-3 font-heading text-xl font-bold uppercase text-forest">
              {activeTab === "ALL" ? "Bạn chưa có đơn đặt sân nào" : "Không có đơn nào ở mục này"}
            </h2>
            <p className="mt-1 font-body text-sm text-ink-muted">
              {activeTab === "ALL"
                ? "Hãy chọn sân yêu thích và đặt lịch thi đấu ngay hôm nay."
                : "Thử chuyển sang tab khác để xem các đơn đặt sân của bạn."}
            </p>
            {activeTab === "ALL" && (
              <Button variant="primary" size="md" to="/fields" className="mt-5">
                Tìm sân ngay
              </Button>
            )}
          </div>
        )}

        {!isLoading && !errorMessage && filteredBookings.length > 0 && (
          <div className="space-y-4">
            {filteredBookings.map((booking) => (
              <BookingHistoryCard
                key={booking.bookingCode}
                booking={booking}
                onRequestCancel={handleOpenCancelModal}
              />
            ))}
          </div>
        )}
      </section>

      <ConfirmModal
        isOpen={isCancelModalOpen}
        title="Xác nhận hủy đơn đặt sân"
        description={
          cancelTarget
            ? `Bạn chắc chắn muốn hủy đơn ${cancelTarget.bookingCode} tại ${cancelTarget.fieldName} (${cancelTarget.subFieldName}, ${formatWeekdayAndDate(cancelTarget.bookingDate)} lúc ${cancelTarget.startTime}–${cancelTarget.endTime})? Khung giờ sẽ được mở lại ngay.`
            : ""
        }
        tone="danger"
        confirmLabel="Xác nhận hủy đơn"
        cancelLabel="Giữ lại đơn"
        isSubmitting={isCancelling}
        error={cancelError}
        onClose={handleCloseCancelModal}
        onAfterClose={handleAfterCloseCancelModal}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}