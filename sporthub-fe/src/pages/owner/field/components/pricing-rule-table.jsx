import { Clock, Loader2, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import DashboardTable from "../../../../components/ui/dashboard-table";
import ToggleSwitch from "../../../../components/ui/toggle-switch";
import { getSlotDurationMinutes } from "../../../../utils/date-utils";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

const PRICING_TABLE_COLUMNS = [
  { key: "time", label: "Khung giờ", className: "px-3.5 py-2.5 text-left" },
  { key: "kind", label: "Loại giờ", className: "px-2.5 py-2.5 text-center" },
  { key: "price", label: "Giá thuê", className: "px-2.5 py-2.5 text-center" },
  { key: "policy", label: "Chính sách", className: "px-2.5 py-2.5 text-center" },
  { key: "status", label: "Trạng thái", className: "px-2.5 py-2.5 text-center" },
  { key: "actions", label: "Thao tác", className: "px-3.5 py-2.5 text-right" },
];

// ===== CỘT PHẢI: BẢNG KHUNG GIỜ & GIÁ (ĐỒNG TRỤC TIÊU ĐỀ, CUỘN NỘI BỘ) =====
export default function PricingRuleTable({
  selectedType,
  pricingRules = [],
  canCreatePreset = false,
  busyRuleId = null,
  onOpenPreset,
  onAddRule,
  onEditRule,
  onToggleActive,
  onRequestDelete,
}) {
  return (
    <div className="flex min-w-0 min-h-0 flex-1 flex-col">
      {/* Đầu cột phải đồng trục 52px */}
      <div className="flex h-[52px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-light-green/70 px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-pale-green text-emerald">
            <Clock className="size-3.5" aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-forest">
              Khung giờ & Bảng giá — {selectedType}
            </h2>
            <span className="hidden font-body text-xs text-ink-muted xl:inline">
              Áp dụng chung cho toàn bộ {selectedType}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {canCreatePreset && (
            <Button
              variant="gold"
              size="xs"
              onClick={onOpenPreset}
              className="shrink-0 whitespace-nowrap"
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>Tạo nhanh 11 ca 90 phút</span>
            </Button>
          )}

          <Button size="xs" onClick={onAddRule} className="shrink-0 whitespace-nowrap">
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Thêm khung giờ</span>
          </Button>
        </div>
      </div>

      {/* Thân bảng */}
      <div className="flex min-h-0 flex-1 flex-col bg-page/60 p-3.5">
        {pricingRules.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-light-green bg-page/55 px-5 py-7 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-pale-green text-emerald">
              <Clock className="size-5" aria-hidden="true" />
            </div>
            <p className="mt-2 font-heading text-base font-bold uppercase tracking-wide text-forest">
              Chưa có bảng giá cho {selectedType}
            </p>
            <p className="mx-auto mt-1 max-w-md font-body text-xs text-ink-muted">
              Khởi tạo nhanh 11 ca chuẩn 90 phút (05:30 – 22:00) trong 1 bước hoặc thêm lẻ từng
              khung giờ mong muốn.
            </p>
            <div className="mt-3.5">
              <Button variant="gold" size="sm" onClick={onOpenPreset}>
                <Sparkles className="size-4" aria-hidden="true" />
                <span>Tạo nhanh 11 ca 90 phút</span>
              </Button>
            </div>
          </div>
        ) : (
          <DashboardTable columns={PRICING_TABLE_COLUMNS} minWidthClass="min-w-[640px]" fillHeight>
            {pricingRules.map((rule) => {
              const isBusy = busyRuleId === rule.id;
              const duration = getSlotDurationMinutes(rule.startTime, rule.endTime);

              return (
                <tr
                  key={rule.id}
                  className={`transition-colors hover:bg-page/60 ${
                    !rule.isActive ? "bg-slate-50/70 opacity-75" : ""
                  }`}
                >
                  <td className="px-3.5 py-2 whitespace-nowrap">
                    <span className="font-body text-sm font-bold text-forest tabular-nums">
                      {rule.startTime} – {rule.endTime}
                    </span>
                    {duration > 0 && (
                      <span className="ml-1.5 font-body text-xs text-ink-muted tabular-nums">
                        {duration}p
                      </span>
                    )}
                  </td>

                  <td className="px-2.5 py-2 text-center whitespace-nowrap">
                    <Badge
                      tone={rule.isPeakHour ? "gold" : "forest"}
                      shape="rounded"
                      size="xs"
                    >
                      {rule.isPeakHour ? "Giờ vàng" : "Giờ thường"}
                    </Badge>
                  </td>

                  <td className="px-2.5 py-2 text-center whitespace-nowrap font-heading text-base font-bold text-forest tabular-nums">
                    {formatCurrencyVnd(rule.price)}
                  </td>

                  <td className="px-2.5 py-2 text-center whitespace-nowrap font-body text-xs font-semibold">
                    {rule.allowPayLater ? (
                      <span className="text-emerald">Cho trả sau</span>
                    ) : (
                      <span className="text-amber-700 tabular-nums">
                        Cọc {rule.depositPercent}%
                      </span>
                    )}
                  </td>

                  <td className="px-2.5 py-2 text-center whitespace-nowrap">
                    <div className="inline-flex items-center justify-center gap-2">
                      <ToggleSwitch
                        checked={Boolean(rule.isActive)}
                        disabled={isBusy}
                        ariaLabel={`${rule.isActive ? "Tạm tắt" : "Bật lại"} khung giờ ${rule.startTime} đến ${rule.endTime}`}
                        onChange={() => onToggleActive?.(rule)}
                      />
                      {isBusy ? (
                        <Loader2
                          className="size-3.5 animate-spin text-emerald"
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          className={`font-body text-xs font-semibold ${
                            rule.isActive ? "text-emerald" : "text-slate-500"
                          }`}
                        >
                          {rule.isActive ? "Đang bật" : "Tạm tắt"}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-3.5 py-2 whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="secondary"
                        size="xs"
                        disabled={isBusy}
                        onClick={() => onEditRule?.(rule)}
                        className="px-2.5"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        <span>Sửa</span>
                      </Button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onRequestDelete?.(rule)}
                        aria-label={`Xóa khung giờ ${rule.startTime} đến ${rule.endTime}`}
                        title="Xóa khung giờ"
                        className="flex size-8 items-center justify-center rounded-lg border border-light-green bg-white text-ink-muted transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-600 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </DashboardTable>
        )}
      </div>
    </div>
  );
}