import { useEffect, useState } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import Badge from "../../components/ui/badge";
import Button from "../../components/ui/button";
import DashboardFilterBar from "../../components/ui/dashboard-filter-bar";
import DashboardPageHeader from "../../components/ui/dashboard-page-header";
import SelectOption from "../../components/ui/select-option";
import Toast from "../../components/ui/toast";
import { useAuth } from "../../hooks/use-auth";
import {
  getAdminUsers,
  rejectAdminPendingOwner,
  updateAdminUserStatus,
} from "../../services/admin-api";
import UserStatusModal from "./components/users/user-status-modal";
import UserTable from "./components/users/user-table";

// ===== 1. CẤU HÌNH BỘ LỌC TRẠNG THÁI & VAI TRÒ =====
const STATUS_TABS = [
  { value: "", label: "Tất cả" },
  { value: "PENDING_APPROVAL", label: "Chờ duyệt" },
  { value: "ACTIVE", label: "Đang hoạt động" },
  { value: "LOCKED", label: "Đã khóa" },
];

const ROLE_OPTIONS = [
  { value: "", label: "Tất cả vai trò" },
  { value: "PLAYER", label: "Người chơi" },
  { value: "FIELD_OWNER", label: "Chủ sân" },
  { value: "ADMIN", label: "Quản trị viên" },
];

const VALID_STATUSES = new Set(STATUS_TABS.map((item) => item.value));
const VALID_ROLES = new Set(ROLE_OPTIONS.map((item) => item.value));

// ===== 2. KHUNG SKELETON KHI ĐANG TẢI BẢNG =====
function UsersTableSkeleton() {
  return (
    <div className="space-y-3 rounded-2xl border border-light-green bg-white p-5 shadow-xs animate-pulse">
      {[1, 2, 3, 4, 5].map((row) => (
        <div key={row} className="h-12 rounded-xl bg-pale-green/70" />
      ))}
    </div>
  );
}

// ===== 3. TRANG QUẢN LÝ TÀI KHOẢN (/admin/users) =====
export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawRole = (searchParams.get("role") || "").toUpperCase();
  const rawStatus = (searchParams.get("status") || "").toUpperCase();
  const roleFilter = VALID_ROLES.has(rawRole) ? rawRole : "";
  const statusFilter = VALID_STATUSES.has(rawStatus) ? rawStatus : "";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  // State cho modal xác nhận & toast kết quả
  const [actionState, setActionState] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  // 3.1. Trì hoãn 300ms khi gõ tìm kiếm để tránh gọi API liên tục từng ký tự
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // 3.2. Tải danh sách tài khoản mỗi khi đổi bộ lọc, từ khóa hoặc reload
  useEffect(() => {
    let isCancelled = false;

    getAdminUsers({
      role: roleFilter,
      status: statusFilter,
      q: debouncedQuery,
    })
      .then((data) => {
        if (isCancelled) return;
        setUsers(Array.isArray(data) ? data : []);
        setError("");
      })
      .catch((err) => {
        if (isCancelled) return;
        setError(err.message || "Không thể tải danh sách tài khoản.");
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
  }, [roleFilter, statusFilter, debouncedQuery, reloadTick]);

  // 3.3. Cập nhật query params trên URL khi đổi bộ lọc
  const updateUrlFilter = (nextRole, nextStatus) => {
    const nextParams = new URLSearchParams();
    if (nextRole) nextParams.set("role", nextRole);
    if (nextStatus) nextParams.set("status", nextStatus);
    setSearchParams(nextParams, { replace: true });
  };

  const handleManualRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setError("");
    try {
      const [data] = await Promise.all([
        getAdminUsers({ role: roleFilter, status: statusFilter, q: debouncedQuery }),
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]);
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Không thể tải lại danh sách tài khoản.");
    } finally {
      setIsRefreshing(false);
    }
  };

  // 3.4. Mở modal & thực hiện duyệt / khóa / mở khóa
  const handleSelectAction = (targetUser, targetStatus) => {
    setActionError("");
    setActionState({ user: targetUser, targetStatus });
    setIsModalOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!actionState || isSubmitting) return;
    const { user: targetUser, targetStatus } = actionState;
    setIsSubmitting(true);
    setActionError("");

    try {
      let successText = `Đã cập nhật tài khoản @${targetUser.username}.`;
      if (targetStatus === "REJECT") {
        await rejectAdminPendingOwner(targetUser.id);
        successText = `Đã từ chối hồ sơ đăng ký của ${targetUser.fullName}.`;
      } else {
        await updateAdminUserStatus(targetUser.id, targetStatus);
        if (targetStatus === "ACTIVE" && targetUser.status === "PENDING_APPROVAL") {
          successText = `Đã phê duyệt chủ sân ${targetUser.fullName}.`;
        } else if (targetStatus === "LOCKED") {
          successText = `Đã khóa tài khoản ${targetUser.fullName}.`;
        } else if (targetStatus === "ACTIVE") {
          successText = `Đã mở khóa tài khoản ${targetUser.fullName}.`;
        }
      }

      setIsModalOpen(false);
      setToastMessage(successText);
      setReloadTick((prev) => prev + 1);
    } catch (err) {
      setActionError(err.message || "Không thể cập nhật trạng thái tài khoản.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasActiveFilter = Boolean(roleFilter || statusFilter || searchInput.trim());

  return (
    <div>
      {/* ===== 3.5. THANH TIÊU ĐỀ TRANG ===== */}
      <DashboardPageHeader
        title="Quản lý tài khoản"
        description="Phê duyệt hồ sơ chủ sân đăng ký mới, khóa hoặc mở khóa tài khoản người dùng."
        actions={
          <>
            {!isLoading && !error && (
              <Badge tone="forest" size="md" className="tabular-nums">
                {users.length} tài khoản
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

      {/* ===== 3.6. VÙNG LỌC & BẢNG DỮ LIỆU ===== */}
      <div className="mx-auto w-full max-w-[1600px] space-y-4 px-4 py-5 sm:px-6 lg:px-8">

        {/* Thanh bộ lọc trạng thái, vai trò & tìm kiếm */}
        <DashboardFilterBar
          tabs={STATUS_TABS}
          activeTab={statusFilter}
          onTabChange={(nextStatus) => updateUrlFilter(roleFilter, nextStatus)}
          tabAriaLabel="Lọc theo trạng thái tài khoản"
          extraFilters={
            <SelectOption
              ariaLabel="Lọc theo vai trò"
              options={ROLE_OPTIONS}
              value={roleFilter}
              onChange={(nextRole) => updateUrlFilter(nextRole, statusFilter)}
              size="sm"
              variant="bordered"
              className="w-full sm:w-36"
            />
          }
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder="Tìm tên, @username, SĐT..."
          searchAriaLabel="Tìm kiếm tài khoản"
          hasActiveFilter={hasActiveFilter}
          onReset={() => {
            setSearchInput("");
            updateUrlFilter("", "");
          }}
        />

        {/* Nội dung bảng / Skeleton / Lỗi */}
        {isLoading ? (
          <UsersTableSkeleton />
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="size-6" aria-hidden="true" />
            </div>
            <h2 className="mt-3 font-heading text-xl font-bold uppercase tracking-wide text-forest">
              Không tải được danh sách tài khoản
            </h2>
            <p className="mt-1 font-body text-sm text-ink-muted">{error}</p>
            <Button variant="primary" size="sm" onClick={handleManualRefresh} className="mt-4">
              Thử tải lại
            </Button>
          </div>
        ) : (
          <UserTable
            users={users}
            currentUserId={currentUser?.id}
            onSelectAction={handleSelectAction}
          />
        )}
      </div>

      {/* Modal xác nhận duyệt / khóa / mở khóa */}
      <UserStatusModal
        isOpen={isModalOpen}
        actionState={actionState}
        isSubmitting={isSubmitting}
        error={actionError}
        onClose={() => setIsModalOpen(false)}
        onAfterClose={() => setActionState(null)}
        onConfirm={handleConfirmAction}
      />

      {/* Thông báo nổi góc dưới giữa màn hình */}
      <Toast message={toastMessage} onClose={() => setToastMessage("")} />
    </div>
  );
}