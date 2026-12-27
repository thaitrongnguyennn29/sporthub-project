import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import Badge from "../../components/ui/badge";
import Button from "../../components/ui/button";
import DashboardFilterBar from "../../components/ui/dashboard-filter-bar";
import DashboardPageHeader from "../../components/ui/dashboard-page-header";
import SelectOption from "../../components/ui/select-option";
import Toast from "../../components/ui/toast";
import {
  approveAdminSupportNewField,
  getAdminSupportTickets,
  replyAdminSupportTicket,
} from "../../services/support-api";
import { formatDateTimeVi } from "../../utils/datetime-utils";
import SupportReplyModal from "./components/support/support-reply-modal";
import SupportTable from "./components/support/support-table";

const STATUS_TABS = [
  { value: "", label: "Tất cả" },
  { value: "OPEN", label: "Chờ xử lý" },
  { value: "RESOLVED", label: "Đã xử lý" },
];

const CATEGORY_META = {
  GENERAL: { label: "Hỗ trợ người chơi", tone: "forest" },
  OWNER_PARTNER: { label: "Hỗ trợ chủ sân", tone: "info" },
  ADD_FIELD: { label: "Xin mở thêm sân", tone: "gold" },
};

const ROLE_META = {
  GUEST: { label: "Khách", tone: "neutral" },
  PLAYER: { label: "Người chơi", tone: "forest" },
  FIELD_OWNER: { label: "Chủ sân", tone: "warning" },
};

const CATEGORY_OPTIONS = [
  { value: "", label: "Mọi phân loại" },
  { value: "GENERAL", label: CATEGORY_META.GENERAL.label },
  { value: "OWNER_PARTNER", label: CATEGORY_META.OWNER_PARTNER.label },
  { value: "ADD_FIELD", label: CATEGORY_META.ADD_FIELD.label },
];

const VALID_STATUSES = new Set(STATUS_TABS.map((item) => item.value));
const VALID_CATEGORIES = new Set(CATEGORY_OPTIONS.map((item) => item.value));

function enrichTickets(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((ticket) => ({
    ...ticket,
    categoryMeta: CATEGORY_META[ticket.category] || CATEGORY_META.GENERAL,
    roleMeta: ROLE_META[ticket.senderRole] || ROLE_META.GUEST,
    createdAtLabel: formatDateTimeVi(ticket.createdAt),
    resolvedAtLabel: formatDateTimeVi(ticket.resolvedAt),
  }));
}

function SupportTableSkeleton() {
  return (
    <div className="space-y-3 rounded-2xl border border-light-green bg-white p-5 shadow-xs animate-pulse">
      {[1, 2, 3, 4, 5].map((row) => (
        <div key={row} className="h-14 rounded-xl bg-pale-green/70" />
      ))}
    </div>
  );
}

// ===== TRANG QUẢN LÝ YÊU CẦU HỖ TRỢ (/admin/support) =====
export default function AdminSupportPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawStatus = (searchParams.get("status") || "").toUpperCase();
  const rawCategory = (searchParams.get("category") || "").toUpperCase();
  const statusFilter = VALID_STATUSES.has(rawStatus) ? rawStatus : "";
  const categoryFilter = VALID_CATEGORIES.has(rawCategory) ? rawCategory : "";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [isReplyOpen, setIsReplyOpen] = useState(false);
  const [submittingAction, setSubmittingAction] = useState("");
  const [replyError, setReplyError] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let isCancelled = false;

    getAdminSupportTickets({
      status: statusFilter,
      category: categoryFilter,
      q: debouncedQuery,
    })
      .then((data) => {
        if (isCancelled) return;
        setTickets(enrichTickets(data));
        setError("");
      })
      .catch((err) => {
        if (isCancelled) return;
        setError(err.message || "Không thể tải danh sách yêu cầu hỗ trợ.");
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
  }, [statusFilter, categoryFilter, debouncedQuery, reloadTick]);

  const updateUrlFilter = (nextStatus, nextCategory) => {
    const nextParams = new URLSearchParams();
    if (nextStatus) nextParams.set("status", nextStatus);
    if (nextCategory) nextParams.set("category", nextCategory);
    setSearchParams(nextParams, { replace: true });
  };

  const handleManualRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setError("");
    try {
      const [data] = await Promise.all([
        getAdminSupportTickets({
          status: statusFilter,
          category: categoryFilter,
          q: debouncedQuery,
        }),
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]);
      setTickets(enrichTickets(data));
    } catch (err) {
      setError(err.message || "Không thể tải lại danh sách yêu cầu.");
    } finally {
      setIsRefreshing(false);
    }
  };
  
  const handleReplySubmit = async (replyText) => {
    if (!selectedTicket || submittingAction) return;
    const cleanReply = (replyText || "").trim();
    const isRejectingNewField =
      selectedTicket.category === "ADD_FIELD" && Boolean(selectedTicket.newField);

    setSubmittingAction("reply");
    setReplyError("");
    try {
      await replyAdminSupportTicket(selectedTicket.id, cleanReply);
      setIsReplyOpen(false);
      setToastMessage(
        isRejectingNewField
          ? `Đã từ chối yêu cầu mở sân của ${selectedTicket.senderName}.`
          : cleanReply
            ? `Đã gửi phản hồi tới ${selectedTicket.senderName}.`
            : `Đã đánh dấu hoàn tất yêu cầu của ${selectedTicket.senderName}.`
      );
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setReplyError(err.message || "Không thể xử lý yêu cầu lúc này.");
    } finally {
      setSubmittingAction("");
    }
  };

  const handleApproveField = async () => {
    if (!selectedTicket || submittingAction) return;

    setSubmittingAction("approve");
    setReplyError("");
    try {
      await approveAdminSupportNewField(selectedTicket.id);
      const grantedName = selectedTicket.newField?.name || "sân mới";
      setIsReplyOpen(false);
      setToastMessage(`Đã duyệt cấp sân "${grantedName}" cho ${selectedTicket.senderName}.`);
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setReplyError(err.message || "Không thể duyệt cấp sân lúc này.");
    } finally {
      setSubmittingAction("");
    }
  };

  const hasActiveFilter = Boolean(statusFilter || categoryFilter || searchInput.trim());

  return (
    <div>
      <DashboardPageHeader
        title="Hỗ trợ & Hợp tác"
        description="Tiếp nhận thắc mắc người chơi, đăng ký đối tác mới và yêu cầu mở thêm sân."
        actions={
          <>
            {!isLoading && !error && (
              <Badge tone="forest" size="md" className="tabular-nums">
                {tickets.length} yêu cầu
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

      <div className="mx-auto w-full max-w-[1600px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">
        <DashboardFilterBar
          tabs={STATUS_TABS}
          activeTab={statusFilter}
          onTabChange={(nextStatus) => updateUrlFilter(nextStatus, categoryFilter)}
          tabAriaLabel="Lọc theo trạng thái xử lý"
          extraFilters={
            <SelectOption
              ariaLabel="Lọc theo phân loại yêu cầu"
              options={CATEGORY_OPTIONS}
              value={categoryFilter}
              onChange={(nextCategory) => updateUrlFilter(statusFilter, nextCategory)}
              size="sm"
              variant="bordered"
              className="w-full sm:w-44"
            />
          }
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder="Tìm người gửi, SĐT, nội dung..."
          searchAriaLabel="Tìm kiếm yêu cầu hỗ trợ"
          hasActiveFilter={hasActiveFilter}
          onReset={() => {
            setSearchInput("");
            updateUrlFilter("", "");
          }}
        />

        {isLoading ? (
          <SupportTableSkeleton />
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-heading text-xl font-bold uppercase tracking-wide text-forest">
              Không tải được danh sách yêu cầu hỗ trợ
            </h2>
            <p className="mt-1 font-body text-sm text-ink-muted">{error}</p>
            <Button variant="primary" size="sm" onClick={handleManualRefresh} className="mt-4">
              Thử tải lại
            </Button>
          </div>
        ) : (
          <SupportTable
            tickets={tickets}
            onSelectTicket={(ticket) => {
              setReplyError("");
              setSelectedTicket(ticket);
              setIsReplyOpen(true);
            }}
          />
        )}
      </div>

      <SupportReplyModal
        isOpen={isReplyOpen}
        ticket={selectedTicket}
        submittingAction={submittingAction}
        error={replyError}
        onClose={() => setIsReplyOpen(false)}
        onAfterClose={() => setSelectedTicket(null)}
        onSubmitReply={handleReplySubmit}
        onApproveField={handleApproveField}
      />

      <Toast message={toastMessage} onClose={() => setToastMessage("")} />
    </div>
  );
}