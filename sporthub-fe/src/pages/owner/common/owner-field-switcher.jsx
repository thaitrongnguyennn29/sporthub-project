import { useRef, useState } from "react";
import { Building2, Check, ChevronsUpDown, PhoneCall, Plus, X } from "lucide-react";
import Button from "../../../components/ui/button";
import Modal from "../../../components/ui/modal";
import { useClickOutside } from "../../../hooks/use-click-outside";
import { useOwnerField } from "../../../hooks/use-owner-field";

// ===== 1. BẢNG MÀU TRẠNG THÁI 3 MỨC CỦA SÂN =====
const STATUS_META = {
  ACTIVE: { label: "Đang hiển thị", dotClass: "bg-emerald-400" },
  HIDDEN: { label: "Đang ẩn", dotClass: "bg-red-400" },
  PENDING_APPROVAL: { label: "Chờ duyệt", dotClass: "bg-amber-400" },
};

// ===== 2. BỘ CHUYỂN CƠ SỞ ĐƠN GIẢN TRÊN ĐẦU SIDEBAR =====
export default function OwnerFieldSwitcher() {
  const { fields, selectedField, selectField } = useOwnerField();
  const [isOpen, setIsOpen] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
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

        {/* 1 thẻ bấm duy nhất cho mọi số lượng sân (1 hay nhiều cơ sở) */}
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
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

        {/* Menu xổ xuống: danh sách sân + nút yêu cầu thêm sân ở chân */}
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

      {/* Hộp thoại hướng dẫn mở thêm sân thứ 2+ qua Quản trị viên */}
      <Modal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        labelledBy="request-field-modal-title"
        maxWidth="max-w-md"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="request-field-modal-title"
                className="font-heading text-xl font-bold text-forest"
              >
                Yêu cầu mở thêm sân
              </h2>
              <p className="mt-1 font-body text-xs font-medium text-ink-muted">
                Áp dụng cho chủ sân vận hành từ 2 sân trở lên
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsRequestModalOpen(false)}
              aria-label="Đóng hộp thoại"
              className="flex size-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-page hover:text-forest cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 space-y-3 rounded-xl border border-emerald/20 bg-page p-4 font-body text-sm text-ink">
            <p>
              Sân thứ 2 trở đi sẽ được{" "}
              <strong className="text-forest">Quản trị viên SPORTHUB</strong> xác minh và cấp khung
              trực tiếp vào tài khoản của bạn.
            </p>
            <div className="flex items-center gap-2.5 rounded-lg border border-light-green bg-white px-3 py-2.5 text-xs font-semibold text-forest">
              <PhoneCall className="size-4 shrink-0 text-emerald" aria-hidden="true" />
              <span>Hotline đối tác SPORTHUB: 0909 000 111</span>
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <Button size="sm" onClick={() => setIsRequestModalOpen(false)}>
              Đã hiểu
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
