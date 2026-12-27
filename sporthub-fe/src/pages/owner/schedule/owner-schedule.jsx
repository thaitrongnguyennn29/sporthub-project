import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, CheckCircle2, ClipboardList, RefreshCw, Trash2 } from "lucide-react";
import Button from "../../../components/ui/button";
import ConfirmModal from "../../../components/ui/confirm-modal";
import DashboardPageHeader from "../../../components/ui/dashboard-page-header";
import Toast from "../../../components/ui/toast";
import { useOwnerField } from "../../../hooks/use-owner-field";
import {
  cancelOwnerBooking,
  createOwnerManualBooking,
  markOwnerBookingPaid,
} from "../../../services/owner-api";
import { formatWeekdayAndDate } from "../../../utils/datetime-utils";
import { formatCurrencyVnd } from "../../../utils/format-utils";
import BookingsTablePanel from "./components/bookings-table-panel";
import ScheduleGridPanel from "./components/schedule-grid-panel";
import BookingDetailModal from "./modals/booking-detail-modal";
import ManualBookingModal from "./modals/manual-booking-modal";

// ===== TRANG LỊCH & ĐƠN ĐẶT CHỦ SÂN (/owner/schedule) =====
export default function OwnerSchedulePage() {
  const { selectedField, selectedFieldId } = useOwnerField();

  const [searchParams, setSearchParams] = useSearchParams();
  const activeView = searchParams.get("view") === "bookings" ? "bookings" : "grid";

  const handleChangeView = (nextView) => {
    if (nextView === "bookings") {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("view", "bookings");
      setSearchParams(nextParams, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };
  
  const [refreshTick, setRefreshTick] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // State modal tác vụ & thông báo
  const [manualTarget, setManualTarget] = useState(null);
  const [isCreatingManual, setIsCreatingManual] = useState(false);
  const [detailBooking, setDetailBooking] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  // ===== 1. LÀM MỚI & TẠO ĐƠN THỦ CÔNG =====
  const handleRefresh = async () => {
    if (!selectedFieldId || isRefreshing) return;
    setIsRefreshing(true);
    setRefreshTick((prev) => prev + 1);
    await new Promise((resolve) => setTimeout(resolve, 350));
    setIsRefreshing(false);
  };

  const handleCreateManualBooking = async (payload) => {
    setIsCreatingManual(true);
    try {
      const created = await createOwnerManualBooking(selectedFieldId, payload);
      setManualTarget(null);
      setRefreshTick((prev) => prev + 1);
      setToastMessage(`Đã tạo đơn ${created.bookingCode} cho ${created.customerName}.`);
    } finally {
      setIsCreatingManual(false);
    }
  };

  // ===== 2. XÁC NHẬN THU TIỀN / HỦY ĐƠN QUA CONFIRM MODAL =====
  const openConfirmAction = (type, booking) => {
    setDetailBooking(null);
    setConfirmError("");
    setConfirmAction({ type, booking });
  };

  const handleConfirmSubmit = async () => {
    if (!confirmAction || isConfirming) return;
    setIsConfirming(true);
    setConfirmError("");
    try {
      const { type, booking } = confirmAction;
      if (type === "mark-paid") {
        await markOwnerBookingPaid(booking.id);
        setToastMessage(`Đã xác nhận thu đủ tiền cho đơn ${booking.bookingCode}.`);
      } else {
        await cancelOwnerBooking(booking.id);
        setToastMessage(`Đã hủy đơn ${booking.bookingCode} và mở lại ca trống.`);
      }
      setConfirmAction(null);
      setRefreshTick((prev) => prev + 1);
    } catch (err) {
      setConfirmError(err.message || "Không thể xử lý thao tác này.");
    } finally {
      setIsConfirming(false);
    }
  };

  const isMarkPaidAction = confirmAction?.type === "mark-paid";

  return (
    <div className="flex flex-col lg:h-screen lg:overflow-hidden">
      {/* ===== 3.1. THANH TIÊU ĐỀ & CHUYỂN CHẾ ĐỘ LƯỚI LỊCH / DANH SÁCH ĐƠN ===== */}
      <div className="shrink-0">
        <DashboardPageHeader
          title="Lịch & Đơn đặt"
          description={
            selectedField
              ? `Theo dõi ca trống, đặt sân trực tiếp và đối soát thu tiền tại ${selectedField.name}.`
              : "Theo dõi lưới lịch và quản lý đơn đặt sân."
          }
          actions={
            <>
              <div
                role="tablist"
                aria-label="Chế độ xem Lịch và Đơn đặt"
                className="inline-flex items-center gap-1 rounded-xl border border-light-green/90 bg-pale-green/60 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeView === "grid"}
                  onClick={() => handleChangeView("grid")}
                  className={`inline-flex h-9 sm:h-7 items-center gap-1.5 rounded-lg px-3 font-body text-xs font-semibold transition-all cursor-pointer ${
                    activeView === "grid"
                      ? "bg-forest text-white shadow-2xs"
                      : "text-ink-muted hover:bg-mint/65 hover:text-forest"
                  }`}
                >
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  <span>Lưới lịch</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeView === "bookings"}
                  onClick={() => handleChangeView("bookings")}
                  className={`inline-flex h-9 sm:h-7 items-center gap-1.5 rounded-lg px-3 font-body text-xs font-semibold transition-all cursor-pointer ${
                    activeView === "bookings"
                      ? "bg-forest text-white shadow-2xs"
                      : "text-ink-muted hover:bg-mint/65 hover:text-forest"
                  }`}
                >
                  <ClipboardList className="size-3.5" aria-hidden="true" />
                  <span>Danh sách đơn</span>
                </button>
              </div>

              <Button
                variant="secondary"
                size="xs"
                disabled={isRefreshing}
                onClick={handleRefresh}
              >
                <RefreshCw
                  className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>Làm mới</span>
              </Button>
            </>
          }
        />
      </div>

      {/* ===== 3.2. NỘI DUNG 2 TAB ĐỘC LẬP ===== */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-3.5 px-4 py-3.5 sm:px-6 lg:px-8">
        {activeView === "grid" ? (
          <ScheduleGridPanel
            fieldId={selectedFieldId}
            refreshTick={refreshTick}
            onRefresh={handleRefresh}
            onSelectAvailable={setManualTarget}
            onSelectBooking={setDetailBooking}
          />
        ) : (
          <BookingsTablePanel
            fieldId={selectedFieldId}
            refreshTick={refreshTick}
            onRefresh={handleRefresh}
            onViewDetail={setDetailBooking}
            onRequestMarkPaid={(booking) => openConfirmAction("mark-paid", booking)}
            onRequestCancel={(booking) => openConfirmAction("cancel", booking)}
          />
        )}
      </div>

      {/* ===== 3.3. CÁC MODAL TÁC VỤ & THÔNG BÁO ===== */}
      <ManualBookingModal
        target={manualTarget}
        isSubmitting={isCreatingManual}
        onClose={() => setManualTarget(null)}
        onSubmit={handleCreateManualBooking}
      />

      <BookingDetailModal
        booking={detailBooking}
        onClose={() => setDetailBooking(null)}
        onRequestMarkPaid={(booking) => openConfirmAction("mark-paid", booking)}
        onRequestCancel={(booking) => openConfirmAction("cancel", booking)}
      />

      <ConfirmModal
        isOpen={Boolean(confirmAction)}
        title={isMarkPaidAction ? "Xác nhận đã thu đủ tiền" : "Hủy đơn đặt sân"}
        description={
          isMarkPaidAction
            ? "Xác nhận khách đã thanh toán đủ phần tiền còn lại tại sân cho đơn này."
            : "Đơn chưa thanh toán sẽ bị hủy và khung giờ sẽ mở trống lại ngay trên hệ thống."
        }
        icon={isMarkPaidAction ? CheckCircle2 : Trash2}
        tone={isMarkPaidAction ? "primary" : "danger"}
        confirmLabel={isMarkPaidAction ? "Xác nhận đã thu" : "Hủy đơn"}
        isSubmitting={isConfirming}
        error={confirmError}
        onClose={() => {
          setConfirmAction(null);
          setConfirmError("");
        }}
        onConfirm={handleConfirmSubmit}
      >
        {confirmAction?.booking && (
          <div className="space-y-1 rounded-xl border border-light-green bg-page/75 px-3.5 py-2.5 font-body text-xs">
            <p className="font-bold text-forest">
              {confirmAction.booking.bookingCode} — {confirmAction.booking.customerName}
            </p>
            <p className="text-ink-muted tabular-nums">
              {confirmAction.booking.subFieldName} (
              {formatWeekdayAndDate(confirmAction.booking.bookingDate)},{" "}
              {confirmAction.booking.startTime} – {confirmAction.booking.endTime})
            </p>
            {isMarkPaidAction && (
              <p className="font-semibold text-emerald tabular-nums">
                Cần thu thêm: {formatCurrencyVnd(confirmAction.booking.remainingAmount)}
              </p>
            )}
          </div>
        )}
      </ConfirmModal>

      <Toast message={toastMessage} onClose={() => setToastMessage("")} />
    </div>
  );
}