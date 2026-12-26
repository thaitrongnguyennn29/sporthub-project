import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle } from "lucide-react";
import Badge from "../../../components/ui/badge";
import Button from "../../../components/ui/button";
import DashboardPageHeader from "../../../components/ui/dashboard-page-header";
import Toast from "../../../components/ui/toast";
import { useOwnerField } from "../../../hooks/use-owner-field";
import {
  getOwnerFieldConfig,
  requestOwnerFieldApproval,
  updateOwnerField,
} from "../../../services/owner-api";
import FieldConfigPanel from "./components/field-config-panel";
import FieldSummaryCard from "./components/field-summary-card";
import FieldEditModal from "./modals/field-edit-modal";

const FIELD_TYPES = ["Sân 5", "Sân 7", "Sân 11"];

// ===== TRANG QUẢN LÝ SÂN (/owner/field) — 1 MÀN HÌNH GOM THEO LOẠI SÂN =====
export default function OwnerFieldPage() {
  const { selectedField, selectedFieldId, reloadFields } = useOwnerField();

  const [selectedType, setSelectedType] = useState("Sân 5");
  const [configState, setConfigState] = useState({
    fieldId: null,
    data: null,
    error: "",
  });

  // State Modal sửa thông tin sân
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSavingField, setIsSavingField] = useState(false);
  const [saveFieldError, setSaveFieldError] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const [isRequestingApproval, setIsRequestingApproval] = useState(false);
  const [requestedApprovalMap, setRequestedApprovalMap] = useState({});
  const [approvalErrorState, setApprovalErrorState] = useState({ fieldId: null, message: "" });

  // Tải trọn bộ cấu hình (field + subFields + pricingRules) mỗi khi đổi sân trên Sidebar
  useEffect(() => {
    if (!selectedFieldId) return;
    let isCancelled = false;

    getOwnerFieldConfig(selectedFieldId)
      .then((data) => {
        if (isCancelled) return;
        setConfigState({ fieldId: selectedFieldId, data, error: "" });
      })
      .catch((err) => {
        if (isCancelled) return;
        setConfigState({
          fieldId: selectedFieldId,
          data: null,
          error: err.message || "Không thể tải cấu hình sân.",
        });
      });

    return () => {
      isCancelled = true;
    };
  }, [selectedFieldId]);

  const reloadConfig = useCallback(async () => {
    if (!selectedFieldId) return;
    try {
      const data = await getOwnerFieldConfig(selectedFieldId);
      setConfigState({ fieldId: selectedFieldId, data, error: "" });
    } catch (err) {
      setConfigState({
        fieldId: selectedFieldId,
        data: null,
        error: err.message || "Không thể tải cấu hình sân.",
      });
    }
  }, [selectedFieldId]);

  const isLoading = configState.fieldId !== selectedFieldId;
  const fieldConfig = isLoading ? null : configState.data;
  const loadError = isLoading ? "" : configState.error;
  const currentField = fieldConfig?.field || selectedField;
  const subFields = useMemo(() => fieldConfig?.subFields || [], [fieldConfig]);
  const pricingRules = useMemo(() => fieldConfig?.pricingRules || [], [fieldConfig]);

  // Danh sách tab khay pill theo loại sân (Sân 5 | Sân 7 | Sân 11)
  const fieldTypeTabs = useMemo(
    () =>
      FIELD_TYPES.map((type) => {
        const count = subFields.filter((sf) => sf.fieldType === type).length;
        return { value: type, label: `${type} (${count})` };
      }),
    [subFields]
  );

  const visibleSubFields = useMemo(
    () => subFields.filter((sf) => sf.fieldType === selectedType),
    [subFields, selectedType]
  );

  const visiblePricingRules = useMemo(
    () => pricingRules.filter((rule) => rule.fieldType === selectedType),
    [pricingRules, selectedType]
  );

  const handleOpenEditModal = () => {
    setSaveFieldError("");
    setIsEditModalOpen(true);
  };

  const handleUpdateField = async (payload) => {
    if (!selectedFieldId) return;
    setIsSavingField(true);
    setSaveFieldError("");
    try {
      const updated = await updateOwnerField(selectedFieldId, payload);
      setConfigState({ fieldId: selectedFieldId, data: updated, error: "" });
      await reloadFields(selectedFieldId);
      setIsEditModalOpen(false);
      setToastMessage("Đã cập nhật thông tin sân thành công.");
    } catch (err) {
      setSaveFieldError(err.message || "Không thể cập nhật thông tin sân, vui lòng thử lại.");
    } finally {
      setIsSavingField(false);
    }
  };

  const handleConfigChanged = async (message) => {
    if (!selectedFieldId) return;
    await Promise.all([reloadConfig(), reloadFields(selectedFieldId)]);
    if (message) setToastMessage(message);
  };

  const handleRequestApproval = async () => {
    if (!selectedFieldId || isRequestingApproval) return;
    setIsRequestingApproval(true);
    setApprovalErrorState({ fieldId: null, message: "" });
    try {
      const res = await requestOwnerFieldApproval(selectedFieldId);
      setRequestedApprovalMap((prev) => ({ ...prev, [selectedFieldId]: true }));
      setToastMessage(res?.message || "Đã gửi yêu cầu duyệt hiển thị tới Quản trị viên.");
    } catch (err) {
      setApprovalErrorState({
        fieldId: selectedFieldId,
        message: err.message || "Không thể gửi yêu cầu duyệt hiển thị lúc này.",
      });
    } finally {
      setIsRequestingApproval(false);
    }
  };

  return (
    <div className="flex flex-col lg:h-screen lg:overflow-hidden">
      <div className="shrink-0">
        <DashboardPageHeader
          title="Quản lý sân"
          description="Thiết lập thông tin chung, danh sách sân con và bảng giá khung giờ theo từng loại sân."
          actions={
            currentField && (
              <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                <Badge tone="forest" size="md" className="tabular-nums">
                  {currentField.activeSubFields}/{currentField.totalSubFields} sân con đang mở
                </Badge>
                <Badge tone="forest" size="md" className="tabular-nums">
                  {currentField.activePricingRules} khung giá đang bật
                </Badge>
              </div>
            )
          }
        />
      </div>

      <div className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-3.5 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* 1. Thẻ tóm tắt sân gọn 1 tầng */}
        <div className="shrink-0">
          <FieldSummaryCard
            field={currentField}
            onOpenEdit={handleOpenEditModal}
            onRequestApproval={handleRequestApproval}
            isRequestingApproval={isRequestingApproval}
            hasRequestedApproval={Boolean(selectedFieldId && requestedApprovalMap[selectedFieldId])}
            approvalError={
              approvalErrorState.fieldId === selectedFieldId ? approvalErrorState.message : ""
            }
          />
        </div>

        {/* 2. Khung gộp duy nhất: Thanh tab loại sân + Sân con + Khung giờ & Bảng giá */}
        {isLoading ? (
          <div className="min-h-0 flex-1 animate-pulse rounded-2xl border border-light-green bg-white" />
        ) : loadError ? (
          <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
            <AlertCircle className="mx-auto size-9 text-red-500" aria-hidden="true" />
            <p className="mt-2 font-body text-sm font-semibold text-red-700">{loadError}</p>
            <div className="mt-4">
              <Button size="sm" onClick={reloadConfig}>
                Thử lại
              </Button>
            </div>
          </div>
        ) : (
          <FieldConfigPanel
            fieldId={selectedFieldId}
            fieldTypeTabs={fieldTypeTabs}
            selectedType={selectedType}
            subFields={visibleSubFields}
            pricingRules={visiblePricingRules}
            onSelectType={setSelectedType}
            onChanged={handleConfigChanged}
          />
        )}
      </div>

      {/* Modal xem & sửa thông tin sân */}
      <FieldEditModal
        isOpen={isEditModalOpen}
        field={currentField}
        isSubmitting={isSavingField}
        serverError={saveFieldError}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleUpdateField}
      />

      <Toast message={toastMessage} onClose={() => setToastMessage("")} />
    </div>
  );
}