import { CheckCircle2, Layers, Loader2, Plus, Trash2, Wrench } from "lucide-react";
import Button from "../../../../components/ui/button";

// ===== CỘT TRÁI: DANH SÁCH SÂN CON (CUỘN DỌC ĐỘC LẬP, CHỊU TẢI 15–30 SÂN) =====
export default function SubFieldList({
  selectedType,
  subFields = [],
  busySubId = null,
  onAdd,
  onToggleStatus,
  onRequestDelete,
}) {
  return (
    <div className="flex shrink-0 flex-col border-b border-light-green/80 lg:w-60 lg:border-b-0 lg:border-r">
      {/* Đầu cột trái đồng trục 52px */}
      <div className="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-light-green/70 px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-pale-green text-emerald">
            <Layers className="size-3.5" aria-hidden="true" />
          </span>
          <h2 className="truncate font-heading text-sm font-bold uppercase tracking-wide text-forest">
            {selectedType}
          </h2>
        </div>

        <Button size="xs" onClick={onAdd} className="shrink-0 px-2.5 whitespace-nowrap">
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Thêm</span>
        </Button>
      </div>

      {/* Danh sách sân con cuộn dọc độc lập */}
      <div className="max-h-48 space-y-2 overflow-y-auto bg-page/60 p-3.5 lg:max-h-none lg:min-h-0 lg:flex-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-soft-green/70 hover:[&::-webkit-scrollbar-thumb]:bg-emerald/70">
        {subFields.length === 0 ? (
          <div className="rounded-xl border border-dashed border-light-green bg-white/80 px-3 py-5 text-center">
            <p className="font-body text-xs text-ink-muted leading-relaxed">
              Chưa có sân con nào thuộc {selectedType}. Bấm{" "}
              <strong className="font-semibold text-forest">Thêm</strong> để khai báo.
            </p>
          </div>
        ) : (
          subFields.map((sf) => {
            const isActive = sf.status === "ACTIVE";
            const isBusy = busySubId === sf.id;

            return (
              <div
                key={sf.id}
                className={`flex min-h-11 lg:h-10 items-center justify-between gap-2 rounded-xl border px-3 py-1 lg:py-0 transition-colors ${
                  isActive
                    ? "border-light-green/90 bg-white hover:border-emerald/45"
                    : "border-amber-200 bg-amber-50/70"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${
                      isActive ? "bg-emerald" : "bg-amber-500"
                    }`}
                  />
                  <span
                    className="truncate font-body text-xs font-bold text-forest"
                    title={sf.name}
                  >
                    {sf.name}
                  </span>
                  {!isActive && (
                    <span className="shrink-0 font-body text-[11px] font-medium text-amber-700">
                      Bảo trì
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5 lg:gap-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onToggleStatus?.(sf)}
                    aria-label={isActive ? `Bảo trì ${sf.name}` : `Mở lại ${sf.name}`}
                    title={isActive ? "Chuyển sang bảo trì" : "Mở hoạt động lại"}
                    className={`flex size-9 lg:size-7 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                      isActive
                        ? "text-amber-700 hover:bg-amber-100"
                        : "text-emerald hover:bg-pale-green"
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : isActive ? (
                      <Wrench className="size-3.5" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onRequestDelete?.(sf)}
                    aria-label={`Xóa ${sf.name}`}
                    title="Xóa sân con"
                    className="flex size-9 lg:size-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
