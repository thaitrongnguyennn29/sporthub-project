import { useState } from "react";
import { Trash2 } from "lucide-react";
import Badge from "../../../../components/ui/badge";
import ConfirmModal from "../../../../components/ui/confirm-modal";
import {
  createOwnerPricingPreset,
  createOwnerPricingRule,
  createOwnerSubField,
  deleteOwnerPricingRule,
  deleteOwnerSubField,
  updateOwnerPricingRule,
  updateOwnerSubField,
} from "../../../../services/owner-api";
import PricingPresetModal from "../modals/pricing-preset-modal";
import PricingRuleModal from "../modals/pricing-rule-modal";
import SubFieldModal from "../modals/sub-field-modal";
import PricingRuleTable from "./pricing-rule-table";
import SubFieldList from "./sub-field-list";

// ===== KHUNG ĐIỀU PHỐI SÂN CON + KHUNG GIỜ & GIÁ THEO LOẠI SÂN =====
export default function FieldConfigPanel({
  fieldId,
  fieldTypeTabs = [],
  selectedType,
  subFields = [],
  pricingRules = [],
  onSelectType,
  onChanged,
}) {
  // State Modal thêm sân con
  const [isAddSubOpen, setIsAddSubOpen] = useState(false);
  const [isSavingSub, setIsSavingSub] = useState(false);
  const [subModalError, setSubModalError] = useState("");
  const [busySubId, setBusySubId] = useState(null);

  // State Modal thêm / sửa khung giá lẻ
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [isSavingRule, setIsSavingRule] = useState(false);
  const [ruleModalError, setRuleModalError] = useState("");

  // State Modal tạo bộ 11 ca 90 phút
  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);
  const [isSavingPreset, setIsSavingPreset] = useState(false);
  const [presetModalError, setPresetModalError] = useState("");

  // State bật/tắt nhanh khung giá & thông báo lỗi chung
  const [busyRuleId, setBusyRuleId] = useState(null);
  const [actionError, setActionError] = useState("");

  // State Modal xác nhận xóa (giữ lại kind/item khi đang đóng để tránh chớp chữ)
  const [deleteDialog, setDeleteDialog] = useState({ open: false, kind: "subField", item: null });
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const activeSubCount = subFields.filter((sf) => sf.status === "ACTIVE").length;
  const activeRuleCount = pricingRules.filter((r) => r.isActive).length;
  const canCreatePreset = pricingRules.length === 0;

  // ===== 1. XỬ LÝ SÂN CON (THÊM / BẢO TRÌ / MỞ LẠI) =====
  const handleAddSubField = async (payload) => {
    if (!fieldId) return;
    setIsSavingSub(true);
    setSubModalError("");
    try {
      await createOwnerSubField(fieldId, payload);
      onSelectType?.(payload.fieldType);
      setIsAddSubOpen(false);
      await onChanged?.(`Đã thêm sân con "${payload.name}".`);
    } catch (err) {
      setSubModalError(err.message || "Không thể thêm sân con, vui lòng thử lại.");
    } finally {
      setIsSavingSub(false);
    }
  };

  const handleToggleSubStatus = async (subField) => {
    if (!fieldId || busySubId) return;
    const nextStatus = subField.status === "ACTIVE" ? "MAINTENANCE" : "ACTIVE";
    setBusySubId(subField.id);
    setActionError("");
    try {
      await updateOwnerSubField(subField.id, {
        name: subField.name,
        fieldType: subField.fieldType,
        status: nextStatus,
      });
      await onChanged?.(
        nextStatus === "MAINTENANCE"
          ? `Đã chuyển "${subField.name}" sang bảo trì.`
          : `Đã mở hoạt động lại cho "${subField.name}".`
      );
    } catch (err) {
      setActionError(err.message || "Không thể đổi trạng thái sân con.");
    } finally {
      setBusySubId(null);
    }
  };

  // ===== 2. XỬ LÝ KHUNG GIỜ & BẢNG GIÁ =====
  const handleOpenAddRule = () => {
    setEditingRule(null);
    setRuleModalError("");
    setActionError("");
    setIsRuleModalOpen(true);
  };

  const handleOpenEditRule = (rule) => {
    setEditingRule(rule);
    setRuleModalError("");
    setActionError("");
    setIsRuleModalOpen(true);
  };

  const handleSaveRule = async (payload) => {
    if (!fieldId) return;
    setIsSavingRule(true);
    setRuleModalError("");
    try {
      if (editingRule) {
        await updateOwnerPricingRule(editingRule.id, payload);
      } else {
        await createOwnerPricingRule(fieldId, payload);
      }
      onSelectType?.(payload.fieldType);
      setIsRuleModalOpen(false);
      await onChanged?.(
        editingRule
          ? `Đã cập nhật khung giờ ${payload.startTime} – ${payload.endTime}.`
          : `Đã thêm khung giờ ${payload.startTime} – ${payload.endTime}.`
      );
    } catch (err) {
      setRuleModalError(err.message || "Không thể lưu khung giờ, vui lòng thử lại.");
    } finally {
      setIsSavingRule(false);
    }
  };

  const handleCreatePreset = async (payload) => {
    if (!fieldId) return;
    setIsSavingPreset(true);
    setPresetModalError("");
    try {
      await createOwnerPricingPreset(fieldId, payload);
      onSelectType?.(payload.fieldType);
      setIsPresetModalOpen(false);
      await onChanged?.(`Đã tạo bộ 11 ca 90 phút cho ${payload.fieldType}.`);
    } catch (err) {
      setPresetModalError(err.message || "Không thể tạo bộ giá mẫu, vui lòng thử lại.");
    } finally {
      setIsSavingPreset(false);
    }
  };

  const handleToggleRuleActive = async (rule) => {
    if (!fieldId || busyRuleId) return;
    const nextActive = !rule.isActive;
    setBusyRuleId(rule.id);
    setActionError("");
    try {
      await updateOwnerPricingRule(rule.id, {
        fieldType: rule.fieldType,
        startTime: rule.startTime,
        endTime: rule.endTime,
        price: rule.price,
        isPeakHour: rule.isPeakHour,
        allowPayLater: rule.allowPayLater,
        depositPercent: rule.depositPercent,
        isActive: nextActive,
      });
      await onChanged?.(
        nextActive
          ? `Đã bật lại khung giờ ${rule.startTime} – ${rule.endTime}.`
          : `Đã tạm tắt khung giờ ${rule.startTime} – ${rule.endTime}.`
      );
    } catch (err) {
      setActionError(err.message || "Không thể đổi trạng thái khung giờ.");
    } finally {
      setBusyRuleId(null);
    }
  };

  // ===== 3. XÁC NHẬN XÓA MỀM SÂN CON / XÓA KHUNG GIỜ =====
  const handleRequestDeleteSubField = (subField) => {
    setDeleteError("");
    setDeleteDialog({ open: true, kind: "subField", item: subField });
  };

  const handleRequestDeleteRule = (rule) => {
    setDeleteError("");
    setDeleteDialog({ open: true, kind: "pricingRule", item: rule });
  };

  const closeDeleteDialog = () => {
    setDeleteDialog((prev) => ({ ...prev, open: false }));
  };

  const handleConfirmDelete = async () => {
    if (!deleteDialog.item || isDeleting) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      if (deleteDialog.kind === "subField") {
        await deleteOwnerSubField(deleteDialog.item.id);
        closeDeleteDialog();
        await onChanged?.(`Đã xóa sân con "${deleteDialog.item.name}".`);
      } else {
        await deleteOwnerPricingRule(deleteDialog.item.id);
        closeDeleteDialog();
        await onChanged?.(
          `Đã xóa khung giờ ${deleteDialog.item.startTime} – ${deleteDialog.item.endTime}.`
        );
      }
    } catch (err) {
      setDeleteError(err.message || "Không thể xóa mục đã chọn, vui lòng thử lại.");
    } finally {
      setIsDeleting(false);
    }
  };

  const isDeletingSub = deleteDialog.kind === "subField";

  return (
    <section
      aria-label={`Cấu hình sân con và bảng giá cho ${selectedType}`}
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-light-green bg-white shadow-xs"
    >
      {/* ===== 4. THANH TAB LOẠI SÂN GẮN ĐẦU KHUNG ===== */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-light-green/80 px-4 py-2.5 sm:px-5">
        <div
          role="tablist"
          aria-label="Chọn loại sân quản lý"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-light-green/80 bg-pale-green/55 p-1"
        >
          {fieldTypeTabs.map((tab) => {
            const isSelected = selectedType === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectType?.(tab.value)}
                className={`h-7 rounded-lg px-3 font-body text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-forest text-white shadow-2xs"
                    : "text-ink-muted hover:bg-mint/65 hover:text-forest"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="forest" size="md" className="tabular-nums">
            {activeSubCount}/{subFields.length} sân con mở
          </Badge>
          <Badge tone="forest" size="md" className="tabular-nums">
            {activeRuleCount}/{pricingRules.length} khung giờ đang bật
          </Badge>
        </div>
      </div>

      {actionError && (
        <div className="shrink-0 px-4 pt-3 sm:px-5">
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 font-body text-xs font-semibold text-red-700"
          >
            {actionError}
          </div>
        </div>
      )}

      {/* ===== 5. THÂN KHUNG CHIA 2 CỘT CUỘN ĐỘC LẬP ===== */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <SubFieldList
          selectedType={selectedType}
          subFields={subFields}
          busySubId={busySubId}
          onAdd={() => {
            setSubModalError("");
            setActionError("");
            setIsAddSubOpen(true);
          }}
          onToggleStatus={handleToggleSubStatus}
          onRequestDelete={handleRequestDeleteSubField}
        />

        <PricingRuleTable
          selectedType={selectedType}
          pricingRules={pricingRules}
          canCreatePreset={canCreatePreset}
          busyRuleId={busyRuleId}
          onOpenPreset={() => {
            setPresetModalError("");
            setActionError("");
            setIsPresetModalOpen(true);
          }}
          onAddRule={handleOpenAddRule}
          onEditRule={handleOpenEditRule}
          onToggleActive={handleToggleRuleActive}
          onRequestDelete={handleRequestDeleteRule}
        />
      </div>

      {/* ===== 6. CÁC MODAL PHỤ TRỢ ===== */}
      <SubFieldModal
        isOpen={isAddSubOpen}
        defaultFieldType={selectedType}
        isSubmitting={isSavingSub}
        serverError={subModalError}
        onClose={() => setIsAddSubOpen(false)}
        onSubmit={handleAddSubField}
      />

      <PricingRuleModal
        isOpen={isRuleModalOpen}
        rule={editingRule}
        defaultFieldType={selectedType}
        isSubmitting={isSavingRule}
        serverError={ruleModalError}
        onClose={() => setIsRuleModalOpen(false)}
        onSubmit={handleSaveRule}
      />

      <PricingPresetModal
        isOpen={isPresetModalOpen}
        defaultFieldType={selectedType}
        isSubmitting={isSavingPreset}
        serverError={presetModalError}
        onClose={() => setIsPresetModalOpen(false)}
        onSubmit={handleCreatePreset}
      />

      <ConfirmModal
        isOpen={deleteDialog.open}
        icon={Trash2}
        tone="danger"
        labelledBy="owner-config-delete-title"
        title={isDeletingSub ? "Xác nhận xóa sân con" : "Xác nhận xóa khung giờ"}
        description={
          isDeletingSub
            ? "Sân con sẽ được ẩn khỏi lịch đặt mới nhưng toàn bộ lịch sử đơn cũ vẫn được giữ nguyên."
            : "Khung giờ này sẽ bị xóa khỏi bảng giá nếu không có đơn đặt chưa đá."
        }
        confirmLabel="Xác nhận xóa"
        isSubmitting={isDeleting}
        error={deleteError}
        onClose={closeDeleteDialog}
        onConfirm={handleConfirmDelete}
      >
        {deleteDialog.item && (
          <div className="rounded-xl border border-light-green bg-page px-3.5 py-2.5 font-body text-xs">
            <p className="font-bold text-forest tabular-nums">
              {isDeletingSub
                ? deleteDialog.item.name
                : `${deleteDialog.item.startTime} – ${deleteDialog.item.endTime}`}
            </p>
            <p className="mt-0.5 text-ink-muted">{deleteDialog.item.fieldType}</p>
          </div>
        )}
      </ConfirmModal>
    </section>
  );
}