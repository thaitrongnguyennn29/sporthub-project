import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Banknote,
  CalendarCheck2,
  Clock,
  RefreshCw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import Button from "../../../components/ui/button";
import DashboardPageHeader from "../../../components/ui/dashboard-page-header";
import KpiCard from "../../../components/ui/kpi-card";
import { useOwnerField } from "../../../hooks/use-owner-field";
import { getOwnerOverview } from "../../../services/owner-api";
import { TODAY_DATE, formatClockTimeVi } from "../../../utils/datetime-utils";
import { formatCurrencyVnd, formatNumberVi } from "../../../utils/format-utils";
import OverviewRevenueHero from "./components/overview-revenue-hero";
import RevenueChartCard from "./components/revenue-chart-card";
import UpcomingBookingsCard from "./components/upcoming-bookings-card";

// ===== 1. KHUNG SKELETON CHỐNG NHẢY BỐ CỤC =====
function OwnerOverviewSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5 animate-pulse">
      <div className="h-36 shrink-0 rounded-2xl bg-mint/50" />
      <div className="grid shrink-0 grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-28 rounded-2xl border border-light-green bg-white" />
        ))}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3.5 lg:grid-cols-12">
        <div className="min-h-56 rounded-2xl border border-light-green bg-white lg:col-span-6" />
        <div className="min-h-56 rounded-2xl border border-light-green bg-white lg:col-span-6" />
      </div>
    </div>
  );
}

// ===== 2. TRANG TỔNG QUAN CHỦ SÂN (/owner) =====
export default function OwnerOverviewPage() {
  const { selectedField, selectedFieldId } = useOwnerField();

  const [overviewState, setOverviewState] = useState({
    fieldId: null,
    data: null,
    error: "",
    lastUpdated: "",
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Tự tải lại số liệu mỗi khi chuyển cơ sở trên Sidebar
  useEffect(() => {
    if (!selectedFieldId) return;
    let isCancelled = false;

    getOwnerOverview(selectedFieldId)
      .then((data) => {
        if (isCancelled) return;
        setOverviewState({
          fieldId: selectedFieldId,
          data,
          error: "",
          lastUpdated: formatClockTimeVi(),
        });
      })
      .catch((err) => {
        if (isCancelled) return;
        setOverviewState({
          fieldId: selectedFieldId,
          data: null,
          error: err.message || "Không thể tải số liệu tổng quan của sân.",
          lastUpdated: "",
        });
      });

    return () => {
      isCancelled = true;
    };
  }, [selectedFieldId]);

  const handleRefresh = async () => {
    if (!selectedFieldId || isRefreshing) return;
    setIsRefreshing(true);
    try {
      const [data] = await Promise.all([
        getOwnerOverview(selectedFieldId),
        new Promise((resolve) => setTimeout(resolve, 350)),
      ]);
      setOverviewState({
        fieldId: selectedFieldId,
        data,
        error: "",
        lastUpdated: formatClockTimeVi(),
      });
    } catch (err) {
      setOverviewState((prev) => ({
        ...prev,
        error: err.message || "Không thể tải lại số liệu tổng quan.",
      }));
    } finally {
      setIsRefreshing(false);
    }
  };

  const isLoading = overviewState.fieldId !== selectedFieldId;
  const overview = isLoading ? null : overviewState.data;
  const loadError = isLoading ? "" : overviewState.error;
  const lastUpdated = isLoading ? "" : overviewState.lastUpdated;

  const occupancyPercent =
    overview && overview.todayTotalSlots > 0
      ? Math.round((overview.todayBookingsCount / overview.todayTotalSlots) * 100)
      : 0;

  return (
    <div className="flex flex-col lg:h-screen lg:overflow-hidden">
      {/* ===== 2.1. THANH TIÊU ĐỀ TRANG ===== */}
      <div className="shrink-0">
        <DashboardPageHeader
          title="Tổng quan"
          description={
            selectedField
              ? `Theo dõi doanh thu, tỷ lệ lấp đầy và lịch thi đấu tại ${selectedField.name}.`
              : "Theo dõi doanh thu và tình hình vận hành sân bóng."
          }
          actions={
            <>
              {lastUpdated && (
                <span className="inline-flex items-center gap-1.5 font-body text-xs text-ink-muted tabular-nums">
                  <Clock className="size-3.5 text-emerald" aria-hidden="true" />
                  <span>Cập nhật lúc {lastUpdated}</span>
                </span>
              )}

              <Button
                variant="secondary"
                size="xs"
                disabled={isLoading || isRefreshing}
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

      {/* ===== 2.2. NỘI DUNG 3 TẦNG KHÓA KHUNG NHÌN DESKTOP ===== */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-3.5 px-4 py-3.5 sm:px-6 lg:px-8">
        {isLoading ? (
          <OwnerOverviewSkeleton />
        ) : loadError || !overview ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-heading text-xl font-bold uppercase tracking-wide text-forest">
              Không tải được dữ liệu tổng quan
            </h2>
            <p className="mt-1 font-body text-sm text-ink-muted">
              {loadError || "Đã có lỗi xảy ra khi kết nối máy chủ."}
            </p>
            <Button size="sm" onClick={handleRefresh} className="mt-4">
              Thử tải lại
            </Button>
          </div>
        ) : (
          <>
            {/* Tầng 1: Hero doanh thu tháng + 2 thẻ cảnh báo */}
            <OverviewRevenueHero overview={overview} fieldName={selectedField?.name} />

            {/* Tầng 2: Lưới 4 thẻ KPI chính */}
            <section aria-label="Chỉ số vận hành hôm nay và tháng này" className="shrink-0">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  title="Ca đặt hôm nay"
                  value={`${overview.todayBookingsCount} / ${overview.todayTotalSlots}`}
                  subtitle={`Tỷ lệ lấp đầy ${occupancyPercent}% trong ngày`}
                  icon={CalendarCheck2}
                  accentClass="border-emerald/20 bg-pale-green text-emerald"
                  to="/owner/schedule"
                />

                <KpiCard
                  title="Thực thu hôm nay"
                  value={formatCurrencyVnd(overview.todayCollectedRevenue)}
                  subtitle={`Còn thu hôm nay: ${formatCurrencyVnd(overview.todayPendingCollectAmount)}`}
                  icon={Wallet}
                  accentClass="border-emerald-200 bg-emerald-50 text-emerald-700"
                  to={`/owner/schedule?view=bookings&date=${TODAY_DATE}`}
                />

                <KpiCard
                  title="Đơn chờ thu hôm nay"
                  value={formatNumberVi(overview.todayUnpaidBookingsCount)}
                  subtitle={`Tổng mọi ngày: ${overview.unpaidBookingsCountAll} đơn cần thu`}
                  icon={Banknote}
                  accentClass="border-amber-200 bg-amber-50 text-amber-700"
                  to={`/owner/schedule?view=bookings&status=NEED_PAYMENT&date=${TODAY_DATE}`}
                />

                <KpiCard
                  title="Đơn chốt tháng này"
                  value={formatNumberVi(overview.monthBookingsCount)}
                  subtitle={`Giá trị: ${formatCurrencyVnd(overview.monthTotalBookingValue)}`}
                  icon={TrendingUp}
                  accentClass="border-sky-200 bg-sky-50 text-sky-700"
                  to="/owner/schedule?view=bookings&status=CONFIRMED"
                />
              </div>
            </section>

            {/* Tầng 3: Biểu đồ 7 ngày (trái) + 5 ca sắp đá hôm nay (phải) */}
            <section
              aria-label="Xu hướng 7 ngày và ca sắp đá"
              className="grid min-h-0 flex-1 grid-cols-1 gap-3.5 lg:grid-cols-12"
            >
              <RevenueChartCard points={overview.revenueLast7Days} />
              <UpcomingBookingsCard bookings={overview.upcomingTodayBookings} />
            </section>
          </>
        )}
      </div>
    </div>
  );
}