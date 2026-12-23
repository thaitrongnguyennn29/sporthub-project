import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarCheck2,
  Clock,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import Button from "../../components/ui/button";
import DashboardPageHeader from "../../components/ui/dashboard-page-header";
import KpiCard from "../../components/ui/kpi-card";
import OverviewHealthSection from "./components/overview/overview-health-section";
import OverviewRevenueHero from "./components/overview/overview-revenue-hero";
import { getAdminOverview } from "../../services/admin-api";
import { formatCurrencyVnd } from "../../utils/format-utils";

const PAGE_TITLE = "Tổng quan hệ thống";
const PAGE_DESCRIPTION =
  "Theo dõi dòng tiền VietQR, tài khoản và hoạt động cụm sân trên toàn nền tảng.";

// ===== 1. KHUNG SKELETON CHỐNG NHẢY BỐ CỤC KHI ĐANG TẢI =====
function OverviewSkeleton() {
  return (
    <div>
      <DashboardPageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
      <div className="mx-auto w-full max-w-[1600px] space-y-4 px-4 py-5 sm:px-6 lg:px-8 animate-pulse">
        <div className="h-48 rounded-3xl bg-mint/50" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-32 rounded-2xl border border-light-green bg-white p-4" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="h-60 rounded-2xl border border-light-green bg-white lg:col-span-7" />
          <div className="h-60 rounded-2xl border border-light-green bg-white lg:col-span-5" />
        </div>
      </div>
    </div>
  );
}

// ===== 2. TRANG TỔNG QUAN HỆ THỐNG ADMIN (/admin) =====
export default function AdminOverviewPage() {
  const [overview, setOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

    const formatCurrentTime = () =>
    new Intl.DateTimeFormat("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(new Date());

  // Tải lần đầu khi mở trang (không gọi setState đồng bộ trong useEffect)
  useEffect(() => {
    let isCancelled = false;

    getAdminOverview()
      .then((data) => {
        if (isCancelled) return;
        setOverview(data);
        setLastUpdated(formatCurrentTime());
      })
      .catch((err) => {
        if (isCancelled) return;
        setError(err.message || "Không thể tải số liệu tổng quan hệ thống.");
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  // Tải lại thủ công khi bấm "Làm mới" hoặc "Thử tải lại"
  const loadOverview = async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError("");

    try {
      const [data] = await Promise.all([
        getAdminOverview(),
        isManualRefresh
          ? new Promise((resolve) => setTimeout(resolve, 400))
          : Promise.resolve(),
      ]);
      setOverview(data);
      setLastUpdated(formatCurrentTime());
    } catch (err) {
      setError(err.message || "Không thể tải số liệu tổng quan hệ thống.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  if (isLoading) {
    return <OverviewSkeleton />;
  }

  if (error || !overview) {
    return (
      <div>
        <DashboardPageHeader title={PAGE_TITLE} description={PAGE_DESCRIPTION} />
        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-heading text-2xl font-bold uppercase tracking-wide text-forest">
              Không tải được dữ liệu tổng quan
            </h2>
            <p className="mt-1.5 font-body text-sm text-ink-muted">
              {error || "Đã có lỗi xảy ra khi kết nối máy chủ."}
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => loadOverview(false)}
              className="mt-5"
            >
              Thử tải lại
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Tính các chỉ số dẫn xuất từ 8 con số thật của Backend
  const totalAccounts = overview.totalPlayers + overview.totalOwners;
  const pendingFieldsCount = overview.pendingFieldsCount || 0;
  const hiddenFieldsCount = Math.max(
    0,
    overview.totalFieldsCount - overview.activeFieldsCount - pendingFieldsCount
  );
  const activeFieldPercent =
    overview.totalFieldsCount > 0
      ? Math.round((overview.activeFieldsCount / overview.totalFieldsCount) * 100)
      : 0;
  const playerPercent =
    totalAccounts > 0 ? Math.round((overview.totalPlayers / totalAccounts) * 100) : 0;
  const avgQrPerConfirmed =
    overview.confirmedBookingsCount > 0
      ? Math.round(overview.totalQrRevenue / overview.confirmedBookingsCount)
      : 0;

  return (
    <div>
      {/* ===== 2.1. THANH TIÊU ĐỀ TRANG & NÚT LÀM MỚI ===== */}
      <DashboardPageHeader
        title={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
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
              disabled={isRefreshing}
              onClick={() => loadOverview(true)}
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

      {/* ===== 2.2. PANEL NỘI DUNG CHÍNH ===== */}
      <div className="mx-auto w-full max-w-[1600px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <OverviewRevenueHero overview={overview} />

        {/* Lưới 4 thẻ KPI chính */}
        <section aria-label="Chỉ số nền tảng">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              title="Người chơi"
              value={overview.totalPlayers.toLocaleString("vi-VN")}
              subtitle={`Chiếm ${playerPercent}% tổng tài khoản`}
              icon={Users}
              accentClass="border-emerald/20 bg-pale-green text-emerald"
              to="/admin/users?role=PLAYER"
            />

            <KpiCard
              title="Chủ sân bóng"
              value={overview.totalOwners.toLocaleString("vi-VN")}
              subtitle={
                overview.pendingOwnersCount > 0
                  ? `Có ${overview.pendingOwnersCount} tài khoản đang chờ duyệt`
                  : "Toàn bộ chủ sân đã qua kiểm duyệt"
              }
              icon={ShieldCheck}
              accentClass="border-amber-200 bg-amber-50 text-amber-700"
              to="/admin/users?role=FIELD_OWNER"
            />

            <KpiCard
              title="Cụm sân đang mở"
              value={`${overview.activeFieldsCount} / ${overview.totalFieldsCount}`}
              subtitle={
                pendingFieldsCount > 0
                  ? `Có ${pendingFieldsCount} cụm sân đang chờ duyệt`
                  : hiddenFieldsCount > 0
                    ? `${hiddenFieldsCount} cụm sân đang tạm ẩn công khai`
                    : "100% cụm sân đang hiển thị công khai"
              }
              icon={Building2}
              accentClass="border-sky-200 bg-sky-50 text-sky-700"
              to={pendingFieldsCount > 0 ? "/admin/fields?status=PENDING_APPROVAL" : "/admin/fields"}
            />

            <KpiCard
              title="Đơn đã xác nhận"
              value={overview.confirmedBookingsCount.toLocaleString("vi-VN")}
              subtitle={`TB ~${formatCurrencyVnd(avgQrPerConfirmed)} QR / đơn chốt`}
              icon={CalendarCheck2}
              accentClass="border-emerald-200 bg-emerald-50 text-emerald-700"
            />
          </div>
        </section>

        <OverviewHealthSection
          overview={overview}
          activeFieldPercent={activeFieldPercent}
          playerPercent={playerPercent}
          totalAccounts={totalAccounts}
        />
      </div>
    </div>
  );
}