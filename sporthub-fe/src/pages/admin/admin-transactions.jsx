import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import Badge from "../../components/ui/badge";
import Button from "../../components/ui/button";
import DashboardFilterBar from "../../components/ui/dashboard-filter-bar";
import DashboardPageHeader from "../../components/ui/dashboard-page-header";
import SelectOption from "../../components/ui/select-option";
import { getAdminTransactions } from "../../services/admin-api";
import TransactionDetailModal from "./components/transactions/transaction-detail-modal";
import TransactionTable from "./components/transactions/transaction-table";

// ===== 1. CẤU HÌNH TAB & LỌC CHI TIẾT TRẠNG THÁI GIAO DỊCH =====
const QUICK_STATUS_TABS = [
  { value: "", label: "Tất cả" },
  { value: "ABNORMAL", label: "Cần đối soát" },
  { value: "CONFIRMED", label: "Hợp lệ" },
];

const DETAIL_STATUS_OPTIONS = [
  { value: "", label: "Mọi loại lỗi" },
  { value: "ABNORMAL", label: "Tất cả bất thường" },
  { value: "OVERPAID", label: "Chuyển dư tiền" },
  { value: "INSUFFICIENT_AMOUNT", label: "Chuyển thiếu tiền" },
  { value: "BOOKING_NOT_FOUND", label: "Sai mã đơn" },
  { value: "BOOKING_NOT_PENDING", label: "Đơn đã đóng / Hết hạn" },
];

const VALID_STATUSES = new Set([
  "",
  "ABNORMAL",
  "OVERPAID",
  "CONFIRMED",
  "INSUFFICIENT_AMOUNT",
  "BOOKING_NOT_FOUND",
  "BOOKING_NOT_PENDING",
]);

// ===== 2. KHUNG SKELETON KHI ĐANG TẢI BẢNG =====
function TransactionsTableSkeleton() {
  return (
    <div className="space-y-3 rounded-2xl border border-light-green bg-white p-5 shadow-xs animate-pulse">
      {[1, 2, 3, 4, 5].map((row) => (
        <div key={row} className="h-14 rounded-xl bg-pale-green/70" />
      ))}
    </div>
  );
}

// ===== 3. TRANG ĐỐI SOÁT GIAO DỊCH QR (/admin/transactions) =====
export default function AdminTransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawStatus = (searchParams.get("status") || "").toUpperCase();
  const statusFilter = VALID_STATUSES.has(rawStatus) ? rawStatus : "";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // 3.1. Trì hoãn 300ms khi gõ từ khóa tìm kiếm
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // 3.2. Tải danh sách giao dịch khi đổi bộ lọc hoặc từ khóa
  useEffect(() => {
    let isCancelled = false;

    getAdminTransactions({
      status: statusFilter,
      q: debouncedQuery,
    })
      .then((data) => {
        if (isCancelled) return;
        setTransactions(Array.isArray(data) ? data : []);
        setError("");
      })
      .catch((err) => {
        if (isCancelled) return;
        setError(err.message || "Không thể tải lịch sử giao dịch VietQR.");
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
  }, [statusFilter, debouncedQuery]);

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
        getAdminTransactions({ status: statusFilter, q: debouncedQuery }),
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]);
      setTransactions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Không thể tải lại danh sách giao dịch.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleOpenDetail = (tx) => {
    setSelectedTransaction(tx);
    setIsDetailOpen(true);
  };

  const isDetailStatusSelected =
    statusFilter === "OVERPAID" ||
    statusFilter === "INSUFFICIENT_AMOUNT" ||
    statusFilter === "BOOKING_NOT_FOUND" ||
    statusFilter === "BOOKING_NOT_PENDING";

  const activeTabValue = isDetailStatusSelected ? "ABNORMAL" : statusFilter;
  const dropdownValue = statusFilter === "CONFIRMED" ? "" : statusFilter;
  const hasActiveFilter = Boolean(statusFilter || searchInput.trim());

  return (
    <div>
      {/* ===== 3.4. THANH TIÊU ĐỀ TRANG ===== */}
      <DashboardPageHeader
        title="Đối soát giao dịch QR"
        description="Theo dõi lịch sử chuyển khoản VietQR tự động và kiểm tra các giao dịch chuyển thiếu, chuyển dư hoặc sai mã."
        actions={
          <>
            {!isLoading && !error && (
              <Badge tone="forest" size="md" className="tabular-nums">
                {transactions.length} giao dịch
              </Badge>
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

      {/* ===== 3.5. BỘ LỌC & BẢNG ĐỐI SOÁT ===== */}
      <div className="mx-auto w-full max-w-[1600px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <DashboardFilterBar
          tabs={QUICK_STATUS_TABS}
          activeTab={activeTabValue}
          onTabChange={updateStatusFilter}
          tabAriaLabel="Lọc theo kết quả đối soát giao dịch"
          extraFilters={
            <SelectOption
              ariaLabel="Lọc chi tiết loại bất thường"
              options={DETAIL_STATUS_OPTIONS}
              value={dropdownValue}
              onChange={updateStatusFilter}
              size="sm"
              variant="bordered"
              className="w-full sm:w-48"
            />
          }
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder="Tìm mã GD, mã đơn, tên/SĐT khách, tên sân..."
          searchAriaLabel="Tìm kiếm giao dịch QR"
          hasActiveFilter={hasActiveFilter}
          onReset={() => {
            setSearchInput("");
            updateStatusFilter("");
          }}
        />

        {isLoading ? (
          <TransactionsTableSkeleton />
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-heading text-xl font-bold uppercase tracking-wide text-forest">
              Không tải được danh sách giao dịch
            </h2>
            <p className="mt-1 font-body text-sm text-ink-muted">{error}</p>
            <Button variant="primary" size="sm" onClick={handleManualRefresh} className="mt-4">
              Thử tải lại
            </Button>
          </div>
        ) : (
          <TransactionTable
            transactions={transactions}
            onSelectTransaction={handleOpenDetail}
          />
        )}
      </div>

      <TransactionDetailModal
        isOpen={isDetailOpen}
        transaction={selectedTransaction}
        onClose={() => setIsDetailOpen(false)}
        onAfterClose={() => setSelectedTransaction(null)}
      />
    </div>
  );
}