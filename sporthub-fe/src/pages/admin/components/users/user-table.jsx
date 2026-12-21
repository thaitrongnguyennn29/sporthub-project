import { CheckCircle2, Lock, Mail, Phone, Shield, Unlock, Users } from "lucide-react";
import Button from "../../../../components/ui/button";
import DashboardTable from "../../../../components/ui/dashboard-table";
import { getInitials } from "../../../../utils/text-utils";

// ===== 1. BẢNG ÁNH XẠ NHÃN & MÀU VAI TRÒ / TRẠNG THÁI =====
const ROLE_META = {
  PLAYER: {
    label: "Người chơi",
    className: "border-light-green bg-pale-green text-forest",
  },
  FIELD_OWNER: {
    label: "Chủ sân",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  ADMIN: {
    label: "Quản trị viên",
    className: "border-emerald bg-emerald text-champagne",
  },
};

const STATUS_META = {
  PENDING_APPROVAL: {
    label: "Chờ duyệt",
    dotClass: "bg-amber-500",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  ACTIVE: {
    label: "Đang hoạt động",
    dotClass: "bg-emerald-500",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  LOCKED: {
    label: "Đã khóa",
    dotClass: "bg-red-500",
    badgeClass: "border-red-200 bg-red-50 text-red-700",
  },
};

function formatCreatedAt(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

const USER_COLUMNS = [
  { label: "Tài khoản", className: "px-5 py-3.5" },
  { label: "Liên hệ", className: "px-4 py-3.5" },
  { label: "Vai trò", className: "px-4 py-3.5 text-center" },
  { label: "Trạng thái", className: "px-4 py-3.5 text-center" },
  { label: "Ngày đăng ký", className: "px-4 py-3.5" },
  { label: "Thao tác", className: "w-px pl-4 pr-5 py-3.5 text-center whitespace-nowrap" },
];

// ===== 2. BẢNG DANH SÁCH TÀI KHOẢN =====
export default function UserTable({ users, currentUserId, onSelectAction }) {
  return (
    <DashboardTable
      columns={USER_COLUMNS}
      isEmpty={users.length === 0}
      emptyIcon={Users}
      emptyTitle="Không có tài khoản nào khớp bộ lọc"
      emptyDescription="Thử đổi trạng thái, vai trò hoặc xóa từ khóa tìm kiếm để xem thêm tài khoản."
      minWidthClass="min-w-[820px]"
    >
            {users.map((item) => {
              const roleMeta = ROLE_META[item.role] || {
                label: item.role,
                className: "border-light-green bg-page text-ink",
              };
              const statusMeta = STATUS_META[item.status] || {
                label: item.status,
                dotClass: "bg-ink-muted",
                badgeClass: "border-light-green bg-page text-ink-muted",
              };

              const isSelf = item.id === currentUserId;
              const isProtected = item.role === "ADMIN" || isSelf;

              return (
                <tr
                  key={item.id}
                  className={`transition-colors hover:bg-page/80 ${
                    item.status === "PENDING_APPROVAL" ? "bg-amber-50/35" : ""
                  }`}
                >
                  {/* Cột 1: Avatar + Họ tên + @username */}
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-light-green bg-pale-green font-heading text-sm font-bold tracking-wider text-forest">
                        {getInitials(item.fullName)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-forest">
                          {item.fullName}
                          {isSelf && (
                            <span className="ml-1.5 rounded-md bg-pale-green px-1.5 py-0.5 text-[11px] font-semibold text-emerald">
                              Bạn
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-ink-muted">@{item.username}</p>
                      </div>
                    </div>
                  </td>

                  {/* Cột 2: SĐT & Email */}
                  <td className="px-4 py-3.5 text-xs text-ink">
                    <div className="flex items-center gap-1.5 font-medium tabular-nums">
                      <Phone className="size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                      <span>{item.phone || "—"}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-ink-muted">
                      <Mail className="size-3.5 shrink-0 text-emerald/70" aria-hidden="true" />
                      <span className="truncate max-w-[200px]">
                        {item.email || "Chưa có email"}
                      </span>
                    </div>
                  </td>

                  {/* Cột 3: Vai trò */}
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${roleMeta.className}`}
                    >
                      {roleMeta.label}
                    </span>
                  </td>

                  {/* Cột 4: Trạng thái */}
                  <td className="px-4 py-3.5 text-center">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${statusMeta.dotClass}`}
                        aria-hidden="true"
                      />
                      <span>{statusMeta.label}</span>
                    </span>
                  </td>

                  {/* Cột 5: Ngày đăng ký */}
                  <td className="px-4 py-3.5 text-xs text-ink-muted tabular-nums whitespace-nowrap">
                    {formatCreatedAt(item.createdAt)}
                  </td>

                  {/* Cột 6: Hành động */}
                  <td className="w-px pl-4 pr-5 py-3.5 text-center whitespace-nowrap">
                    {isProtected ? (
                      <span className="inline-flex items-center justify-center gap-1 text-xs font-medium text-ink-muted/80">
                        <Shield className="size-3.5" aria-hidden="true" />
                        <span>Được bảo vệ</span>
                      </span>
                    ) : (
                      <div className="inline-flex items-center justify-center gap-2">
                        {item.status === "PENDING_APPROVAL" && (
                          <Button
                            variant="successOutline"
                            size="xs"
                            onClick={() => onSelectAction(item, "ACTIVE")}
                          >
                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                            <span>Duyệt</span>
                          </Button>
                        )}

                        {item.status !== "LOCKED" ? (
                          <Button
                            variant="dangerSoft"
                            size="xs"
                            onClick={() => onSelectAction(item, "LOCKED")}
                          >
                            <Lock className="size-3.5" aria-hidden="true" />
                            <span>Khóa</span>
                          </Button>
                        ) : (
                          <Button
                            variant="warningOutline"
                            size="xs"
                            onClick={() => onSelectAction(item, "ACTIVE")}
                          >
                            <Unlock className="size-3.5" aria-hidden="true" />
                            <span>Mở khóa</span>
                          </Button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
    </DashboardTable>
  );
}