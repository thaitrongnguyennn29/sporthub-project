import { Eye, Mail, MessageSquareText, Phone, Reply } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import DashboardTable from "../../../../components/ui/dashboard-table";

const SUPPORT_COLUMNS = [
  { label: "Người gửi", className: "w-[23%] pl-5 pr-4 py-3.5" },
  { label: "Phân loại", className: "w-[14%] px-4 py-3.5 text-center whitespace-nowrap" },
  { label: "Nội dung yêu cầu", className: "w-[33%] px-4 py-3.5" },
  { label: "Thời gian", className: "w-[13%] px-4 py-3.5 whitespace-nowrap" },
  { label: "Trạng thái", className: "w-[11%] px-4 py-3.5 text-center whitespace-nowrap" },
  { label: "Thao tác", className: "w-px pl-4 pr-3.5 py-3.5 text-right whitespace-nowrap" },
];

// ===== BẢNG DANH SÁCH YÊU CẦU HỖ TRỢ & HỢP TÁC =====
export default function SupportTable({ tickets, onSelectTicket }) {
  return (
    <DashboardTable
      columns={SUPPORT_COLUMNS}
      isEmpty={tickets.length === 0}
      emptyIcon={MessageSquareText}
      emptyTitle="Không có yêu cầu hỗ trợ nào"
      emptyDescription="Thử đổi trạng thái, phân loại hoặc xóa từ khóa tìm kiếm để xem thêm."
      minWidthClass="min-w-[940px]"
    >
      {tickets.map((ticket) => {
        const isOpen = ticket.status === "OPEN";
        const { categoryMeta, roleMeta } = ticket;

        return (
          <tr
            key={ticket.id}
            className={`transition-colors hover:bg-page/80 ${isOpen ? "bg-amber-50/35" : ""}`}
          >
            {/* Cột 1: Người gửi & liên hệ */}
            <td className="pl-5 pr-4 py-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-forest">{ticket.senderName}</span>
                <Badge tone={roleMeta.tone} size="xs">
                  {roleMeta.label}
                </Badge>
              </div>
              {ticket.senderUsername && (
                <p className="mt-0.5 text-xs font-medium text-emerald">@{ticket.senderUsername}</p>
              )}
              <div className="mt-1 space-y-0.5 text-xs text-ink-muted">
                <p className="flex items-center gap-1.5 tabular-nums">
                  <Phone className="size-3 shrink-0 text-emerald/80" aria-hidden="true" />
                  <span>{ticket.senderPhone}</span>
                </p>
                {ticket.senderEmail && (
                  <p className="flex items-center gap-1.5 truncate max-w-[220px]" title={ticket.senderEmail}>
                    <Mail className="size-3 shrink-0 text-emerald/80" aria-hidden="true" />
                    <span className="truncate">{ticket.senderEmail}</span>
                  </p>
                )}
              </div>
            </td>

            {/* Cột 2: Phân loại */}
            <td className="px-4 py-3.5 text-center">
              <Badge tone={categoryMeta.tone} size="sm">
                {categoryMeta.label}
              </Badge>
            </td>

            {/* Cột 3: Tiêu đề & nội dung tóm tắt */}
            <td className="px-4 py-3.5">
              <p className="font-semibold text-forest line-clamp-1">{ticket.subject}</p>
              {ticket.newField && (
                <p className="mt-0.5 text-xs font-medium text-emerald line-clamp-1">
                  {ticket.newField.streetAddress}, {ticket.newField.ward}
                  {ticket.newField.legacyArea ? ` (${ticket.newField.legacyArea})` : ""}
                </p>
              )}
              <p className="mt-1 text-xs text-ink-muted line-clamp-2 whitespace-pre-line">
                {ticket.content}
              </p>
            </td>

            {/* Cột 4: Thời gian gửi */}
            <td className="px-4 py-3.5 text-xs text-ink-muted tabular-nums">
              {ticket.createdAtLabel}
            </td>

            {/* Cột 5: Trạng thái xử lý */}
            <td className="px-4 py-3.5 text-center">
              {isOpen ? (
                <Badge tone="warning" dot>
                  Chờ xử lý
                </Badge>
              ) : (
                <Badge tone="success" dot>
                  Đã xử lý
                </Badge>
              )}
            </td>

            {/* Cột 6: Nút mở modal phản hồi / xem chi tiết */}
            <td className="w-px pl-4 pr-3.5 py-3.5 text-right whitespace-nowrap">
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  variant={isOpen ? "primary" : "secondary"}
                  size="xs"
                  onClick={() => onSelectTicket(ticket)}
                >
                  {isOpen ? (
                    <>
                      <Reply className="size-3.5" aria-hidden="true" />
                      <span>Xử lý</span>
                    </>
                  ) : (
                    <>
                      <Eye className="size-3.5" aria-hidden="true" />
                      <span>Chi tiết</span>
                    </>
                  )}
                </Button>
              </div>
            </td>
          </tr>
        );
      })}
    </DashboardTable>
  );
}