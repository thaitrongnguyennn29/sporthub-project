import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  MapPin,
  Phone,
  Star,
} from "lucide-react";
import Button from "../../../../components/ui/button";
import DashboardTable from "../../../../components/ui/dashboard-table";
import { buildFieldPath } from "../../../../utils/text-utils";

const FIELD_COLUMNS = [
  { label: "Cụm sân", className: "w-[32%] pl-5 pr-4 py-3.5" },
  { label: "Chủ sân", className: "w-[22%] px-4 py-3.5" },
  { label: "Sân con", className: "w-[12%] px-4 py-3.5 text-center whitespace-nowrap" },
  { label: "Đơn chốt", className: "w-[11%] px-4 py-3.5 text-center whitespace-nowrap" },
  { label: "Trạng thái", className: "w-[14%] px-4 py-3.5 text-center whitespace-nowrap" },
  { label: "Thao tác", className: "w-px pl-4 pr-5 py-3.5 text-center whitespace-nowrap" },
];

const FIELD_STATUS_META = {
  PENDING_APPROVAL: {
    label: "Chờ duyệt",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    dotClass: "bg-amber-500",
    rowClass: "bg-amber-50/35",
  },
  ACTIVE: {
    label: "Đang hiển thị",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dotClass: "bg-emerald-500",
    rowClass: "",
  },
  HIDDEN: {
    label: "Đang ẩn",
    badgeClass: "border-red-200 bg-red-50 text-red-700",
    dotClass: "bg-red-500",
    rowClass: "bg-red-50/25",
  },
};

// ===== BẢNG DANH SÁCH TOÀN BỘ CỤM SÂN (ADMIN — 3 TRẠNG THÁI) =====
export default function FieldTable({ fields, onSelectStatus }) {
  return (
    <DashboardTable
      columns={FIELD_COLUMNS}
      isEmpty={fields.length === 0}
      emptyIcon={Building2}
      emptyTitle="Không có cụm sân nào khớp bộ lọc"
      emptyDescription="Thử đổi trạng thái hiển thị hoặc xóa từ khóa tìm kiếm để xem thêm cụm sân."
      minWidthClass="min-w-[900px]"
    >
      {fields.map((field) => {
        const publicPath = buildFieldPath(field);
        const isOwnerLocked = field.ownerStatus === "LOCKED";
        const isActive = field.status === "ACTIVE";
        const isPending = field.status === "PENDING_APPROVAL";
        const statusMeta = FIELD_STATUS_META[field.status] || FIELD_STATUS_META.HIDDEN;

        return (
          <tr
            key={field.id}
            className={`transition-colors hover:bg-page/80 ${statusMeta.rowClass}`}
          >
            {/* Cột 1: Tên cụm sân, link công khai, địa chỉ & đánh giá */}
            <td className="pl-5 pr-4 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {isActive ? (
                    <a
                      href={publicPath}
                      target="_blank"
                      rel="noreferrer"
                      title="Mở trang công khai của cụm sân ở tab mới"
                      className="group inline-flex items-center gap-1.5 font-semibold text-forest transition-colors hover:text-emerald"
                    >
                      <span>{field.name}</span>
                      <ExternalLink
                        className="size-3.5 shrink-0 text-emerald/60 transition-colors group-hover:text-emerald"
                        aria-hidden="true"
                      />
                    </a>
                  ) : (
                    <span className="font-semibold text-ink-muted">{field.name}</span>
                  )}
                </div>

                <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                  <MapPin className="size-3.5 shrink-0 text-emerald/80" aria-hidden="true" />
                  <span className="truncate max-w-[340px]" title={field.address}>
                    {field.address}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1 font-semibold text-forest tabular-nums">
                    <Star className="size-3.5 fill-gold text-gold" aria-hidden="true" />
                    <span>{Number(field.rating || 0).toFixed(1)}</span>
                  </span>
                  <span aria-hidden="true" className="size-1 rounded-full bg-emerald/50" />
                  <span className="tabular-nums">{field.reviewsCount || 0} đánh giá</span>
                </div>
              </div>
            </td>

            {/* Cột 2: Chủ sân & SĐT */}
            <td className="px-4 py-3.5 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-forest">{field.ownerName}</span>
                {isOwnerLocked && (
                  <span className="rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">
                    Đã khóa
                  </span>
                )}
              </div>
              {field.ownerUsername && (
                <p className="mt-0.5 text-ink-muted">@{field.ownerUsername}</p>
              )}
              <div className="mt-1 flex items-center gap-1.5 text-ink-muted tabular-nums">
                <Phone className="size-3.5 shrink-0 text-emerald/75" aria-hidden="true" />
                <span>{field.ownerPhone || field.phone || "—"}</span>
              </div>
            </td>

            {/* Cột 3: Sân con hoạt động / tổng */}
            <td className="px-4 py-3.5 text-center whitespace-nowrap">
              <span className="font-semibold text-forest tabular-nums">
                {field.activeSubFieldsCount} / {field.totalSubFieldsCount}
              </span>
              <p className="mt-0.5 text-[11px] text-ink-muted">đang mở</p>
            </td>

            {/* Cột 4: Tổng đơn CONFIRMED */}
            <td className="px-4 py-3.5 text-center whitespace-nowrap">
              <span className="font-semibold text-forest tabular-nums">
                {Number(field.confirmedBookingsCount || 0).toLocaleString("vi-VN")}
              </span>
            </td>

            {/* Cột 5: Trạng thái cụm sân */}
            <td className="px-4 py-3.5 text-center whitespace-nowrap">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
              >
                <span className={`size-1.5 rounded-full ${statusMeta.dotClass}`} aria-hidden="true" />
                <span>{statusMeta.label}</span>
              </span>
            </td>

            {/* Cột 6: Thao tác duyệt / ẩn / mở lại (đồng bộ 3 màu nút với /admin/users) */}
            <td className="w-px pl-4 pr-5 py-3.5 text-center whitespace-nowrap">
              {isPending ? (
                <Button
                  variant="successOutline"
                  size="xs"
                  onClick={() => onSelectStatus(field, "ACTIVE")}
                >
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  <span>Duyệt</span>
                </Button>
              ) : isActive ? (
                <Button
                  variant="dangerSoft"
                  size="xs"
                  onClick={() => onSelectStatus(field, "HIDDEN")}
                >
                  <EyeOff className="size-3.5" aria-hidden="true" />
                  <span>Ẩn sân</span>
                </Button>
              ) : (
                <Button
                  variant="warningOutline"
                  size="xs"
                  onClick={() => onSelectStatus(field, "ACTIVE")}
                >
                  <Eye className="size-3.5" aria-hidden="true" />
                  <span>Mở lại</span>
                </Button>
              )}
            </td>
          </tr>
        );
      })}
    </DashboardTable>
  );
}
