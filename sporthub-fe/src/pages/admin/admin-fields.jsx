import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import Button from "../../components/ui/button";
import DashboardFilterBar from "../../components/ui/dashboard-filter-bar";
import DashboardPageHeader from "../../components/ui/dashboard-page-header";
import Toast from "../../components/ui/toast";
import { getAdminFields, updateAdminFieldStatus } from "../../services/admin-api";
import FieldActiveModal from "./components/fields/field-active-modal";
import FieldTable from "./components/fields/field-table";

// ===== 1. CẤU HÌNH TAB LỌC 3 TRẠNG THÁI CỤM SÂN =====
const STATUS_TABS = [
  { value: "", label: "Tất cả" },
  { value: "PENDING_APPROVAL", label: "Chờ duyệt" },
  { value: "ACTIVE", label: "Đang hiển thị" },
  { value: "HIDDEN", label: "Đang ẩn" },
];

const VALID_STATUS_VALUES = new Set(STATUS_TABS.map((item) => item.value));

// ===== 2. KHUNG SKELETON KHI ĐANG TẢI BẢNG =====
function FieldsTableSkeleton() {
  return (
    <div className="space-y-3 rounded-2xl border border-light-green bg-white p-5 shadow-xs animate-pulse">
      {[1, 2, 3, 4, 5, 6].map((row) => (
        <div key={row} className="h-14 rounded-xl bg-pale-green/70" />
      ))}
    </div>
  );
}

// ===== 3. TRANG QUẢN LÝ CỤM SÂN (/admin/fields) =====
export default function AdminFieldsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawStatus = (searchParams.get("status") || "").toUpperCase();
  const statusFilter = VALID_STATUS_VALUES.has(rawStatus) ? rawStatus : "";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [fields, setFields] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  // State modal xác nhận & toast
  const [actionState, setActionState] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  // 3.1. Trì hoãn 300ms khi gõ từ khóa tìm kiếm
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // 3.2. Tải danh sách cụm sân khi đổi tab, từ khóa hoặc reload
  useEffect(() => {
    let isCancelled = false;

    getAdminFields({
      status: statusFilter,
      q: debouncedQuery,
    })
      .then((data) => {
        if (isCancelled) return;
        setFields(Array.isArray(data) ? data : []);
        setError("");
      })
      .catch((err) => {
        if (isCancelled) return;
        setError(err.message || "Không thể tải danh sách cụm sân.");
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [statusFilter, debouncedQuery, reloadTick]);

  // 3.3. Đồng bộ query param ?status= trên URL
  const updateStatusFilter = (nextStatus) => {
    const nextParams = new URLSearchParams();
    if (nextStatus) nextParams.set("status", nextStatus);
    setSearchParams(nextParams, { replace: true });
  };

  const handleManualRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setError("");
    try {
      const [data] = await Promise.all([
        getAdminFields({ status: statusFilter, q: debouncedQuery }),
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]);
      setFields(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Không thể tải lại danh sách cụm sân.");
    } finally {
      setIsRefreshing(false);
    }
  };

  // 3.4. Mở modal & gọi API duyệt / ẩn / mở lại cụm sân (BE tự xóa cache Redis)
  const handleSelectStatus = (field, nextStatus) => {
    setActionError("");
    setActionState({ field, nextStatus });
  };

  const handleConfirmStatus = async () => {
    if (!actionState || isSubmitting) return;
    const { field, nextStatus } = actionState;
    setIsSubmitting(true);
    setActionError("");

    try {
      await updateAdminFieldStatus(field.id, nextStatus);
      setActionState(null);

      let message = `Đã ẩn cụm sân ${field.name} khỏi trang công khai.`;
      if (nextStatus === "ACTIVE" && field.status === "PENDING_APPROVAL") {
        message = `Đã duyệt mở hiển thị cụm sân ${field.name}.`;
      } else if (nextStatus === "ACTIVE") {
        message = `Đã mở hiển thị lại cụm sân ${field.name}.`;
      }
      setToastMessage(message);
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setActionError(err.message || "Không thể cập nhật trạng thái cụm sân.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasActiveFilter = Boolean(statusFilter || searchInput.trim());

  return (
    <div>
      {/* ===== 3.5. THANH TIÊU ĐỀ TRANG ===== */}
      <DashboardPageHeader
        title="Quản lý cụm sân"
        description="Duyệt cụm sân mới, kiểm soát hiển thị công khai và tự động làm mới cache Redis."
        actions={
          <>
            {!isLoading && !error && (
              <span className="rounded-full border border-light-green bg-pale-green/70 px-3 py-1 font-body text-xs font-semibold text-forest tabular-nums">
                {fields.length} cụm sân
              </span>
            )}

            <Button
              variant="secondary"
              size="xs"
              disabled={isRefreshing}
              onClick={handleManualRefresh}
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

      {/* ===== 3.6. BỘ LỌC & BẢNG CỤM SÂN ===== */}
      <div className="mx-auto w-full max-w-[1600px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <DashboardFilterBar
          tabs={STATUS_TABS}
          activeTab={statusFilter}
          onTabChange={updateStatusFilter}
          tabAriaLabel="Lọc theo trạng thái cụm sân"
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder="Tìm tên sân, phường, chủ sân..."
          searchAriaLabel="Tìm kiếm cụm sân"
          hasActiveFilter={hasActiveFilter}
          onReset={() => {
            setSearchInput("");
            updateStatusFilter("");
          }}
        />

        {isLoading ? (
          <FieldsTableSkeleton />
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-heading text-xl font-bold uppercase tracking-wide text-forest">
              Không tải được danh sách cụm sân
            </h2>
            <p className="mt-1 font-body text-sm text-ink-muted">{error}</p>
            <Button variant="primary" size="sm" onClick={handleManualRefresh} className="mt-4">
              Thử tải lại
            </Button>
          </div>
        ) : (
          <FieldTable fields={fields} onSelectStatus={handleSelectStatus} />
        )}
      </div>

      {/* Modal xác nhận duyệt / ẩn / mở lại cụm sân */}
      <FieldActiveModal
        actionState={actionState}
        isSubmitting={isSubmitting}
        error={actionError}
        onClose={() => setActionState(null)}
        onConfirm={handleConfirmStatus}
      />

      {/* Thông báo nổi */}
      <Toast message={toastMessage} onClose={() => setToastMessage("")} />
    </div>
  );
}
