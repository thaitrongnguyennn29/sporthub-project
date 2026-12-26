import { useRef, useState } from "react";
import { Building2, Check, ChevronsUpDown, Plus } from "lucide-react";
import Toast from "../../../components/ui/toast";
import { useClickOutside } from "../../../hooks/use-click-outside";
import { useOwnerField } from "../../../hooks/use-owner-field";
import AddFieldModal from "./add-field-modal";

// ===== 1. BẢNG MÀU TRẠNG THÁI 3 MỨC CỦA SÂN =====
const STATUS_META = {
  ACTIVE: { label: "Đang hiển thị", dotClass: "bg-emerald-400" },
  HIDDEN: { label: "Đang ẩn", dotClass: "bg-red-400" },
  PENDING_APPROVAL: { label: "Chờ duyệt", dotClass: "bg-amber-400" },
};

// ===== 2. BỘ CHUYỂN CƠ SỞ ĐƠN GIẢN TRÊN ĐẦU SIDEBAR =====
export default function OwnerFieldSwitcher() {
  const { fields, selectedField, selectField, reloadFields } = useOwnerField();
  const [isOpen, setIsOpen] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const containerRef = useRef(null);

  useClickOutside(containerRef, () => setIsOpen(false), isOpen);

  if (!selectedField) return null;

  const activeStatus = STATUS_META[selectedField.status] || STATUS_META.PENDING_APPROVAL;

  const handleSelect = (fieldId) => {
    selectField(fieldId);
    setIsOpen(false);
  };

  return (
    <>
      <div ref={containerRef} className="relative">
        <p className="mb-1.5 px-1 font-body text-[11px] font-bold uppercase tracking-widest text-soft-green/70">
          Cơ sở
        </p>

        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => {
            const nextOpen = !isOpen;
            setIsOpen(nextOpen);
            if (nextOpen) reloadFields();
          }}
          className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70 cursor-pointer ${
            isOpen
              ? "border-champagne/50 bg-white/12"
              : "border-white/12 bg-white/6 hover:bg-white/10"
          }`}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gold/20 text-champagne">
            <Building2 className="size-4" aria-hidden="true" />
          </span>

          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate font-body text-sm font-bold text-white">
              {selectedField.name}
            </span>
            <span className="mt-1 flex items-center gap-1.5 font-body text-xs text-soft-green">
              <span
                aria-hidden="true"
                className={`size-1.5 shrink-0 rounded-full ${activeStatus.dotClass}`}
              />
              <span className="truncate">{activeStatus.label}</span>
            </span>
          </span>

          <ChevronsUpDown className="size-4 shrink-0 text-white/65" aria-hidden="true" />
        </button>

        <div
          role="listbox"
          aria-label="Chọn sân vận hành"
          className={`absolute inset-x-0 top-full z-50 mt-2 origin-top transition-all duration-150 ${
            isOpen
              ? "visible scale-100 opacity-100"
              : "pointer-events-none invisible scale-95 opacity-0"
          }`}
        >
          <div className="overflow-hidden rounded-2xl border border-emerald/25 bg-pale-green text-ink shadow-[0_16px_40px_rgba(14,36,31,0.32)] divide-y divide-emerald/15">
            <div className="max-h-60 space-y-0.5 overflow-y-auto p-1.5">
              {fields.map((field) => {
                const isSelected = field.id === selectedField.id;
                const meta = STATUS_META[field.status] || STATUS_META.PENDING_APPROVAL;
                return (
                  <button
                    key={field.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(field.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-mint/70 text-forest"
                        : "text-ink hover:bg-mint/45 hover:text-forest"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-2 shrink-0 rounded-full ${meta.dotClass}`}
                    />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate font-body text-xs font-bold">
                        {field.name}
                      </span>
                      <span className="mt-0.5 block truncate font-body text-[11px] text-ink-muted">
                        {field.ward} ({field.activeSubFields}/{field.totalSubFields} sân con)
                      </span>
                    </span>
                    {isSelected && (
                      <Check className="size-4 shrink-0 text-emerald" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsRequestModalOpen(true);
                }}
                className="flex h-9 w-full items-center gap-2 rounded-xl px-2.5 font-body text-xs font-semibold text-emerald transition-colors hover:bg-mint/60 hover:text-forest cursor-pointer"
              >
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                <span>Yêu cầu thêm sân mới</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <AddFieldModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        onSuccess={setToastMessage}
      />

      <Toast message={toastMessage} onClose={() => setToastMessage("")} />
    </>
  );
}