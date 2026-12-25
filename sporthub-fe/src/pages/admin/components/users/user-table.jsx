import { CheckCircle2, Lock, Mail, Phone, Shield, Unlock, Users, XCircle } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import DashboardTable from "../../../../components/ui/dashboard-table";
import { getInitials } from "../../../../utils/text-utils";

// ===== 1. BẢNG ÁNH XẠ NHÃN & MÀU VAI TRÒ / TRẠNG THÁI =====
const ROLE_META = {
  PLAYER: { label: "Người chơi", tone: "forest" },
  FIELD_OWNER: { label: "Chủ sân", tone: "warning" },
  ADMIN: { label: "Quản trị viên", tone: "brand" },
};

const STATUS_META = {
  PENDING_APPROVAL: { label: "Chờ duyệt", tone: "warning" },
  ACTIVE: { label: "Đang hoạt động", tone: "success" },
  LOCKED: { label: "Đã khóa", tone: "danger" },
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
                tone: "neutral",
              };
              const statusMeta = STATUS_META[item.status] || {
                label: item.status,
                tone: "neutral",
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
                    <Badge tone={roleMeta.tone}>{roleMeta.label}</Badge>
                  </td>

                  {/* Cột 4: Trạng thái */}
                  <td className="px-4 py-3.5 text-center">
                    <Badge tone={statusMeta.tone} dot>
                      {statusMeta.label}
                    </Badge>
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
                      {item.status === "PENDING_APPROVAL" ? (
                        <>
                          <Button
                            variant="successOutline"
                            size="xs"
                            onClick={() => onSelectAction(item, "ACTIVE")}
                          >
                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                            <span>Duyệt</span>
                          </Button>
                          <Button
                            variant="dangerSoft"
                            size="xs"
                            onClick={() => onSelectAction(item, "REJECT")}
                          >
                            <XCircle className="size-3.5" aria-hidden="true" />
                            <span>Từ chối</span>
                          </Button>
                        </>
                      ) : item.status === "ACTIVE" ? (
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