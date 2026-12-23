import { useCallback, useEffect, useMemo, useState } from "react";
import { OwnerFieldContext } from "../hooks/use-owner-field";
import { getOwnerFields } from "../services/owner-api";

const STORAGE_KEY = "sporthub_owner_selected_field_id";

// ===== 1. ĐỌC ID CƠ SỞ ĐÃ CHỌN TỪ LẦN TRƯỚC =====
function readStoredFieldId() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

// ===== 2. PROVIDER QUẢN LÝ CƠ SỞ ĐANG VẬN HÀNH CỦA CHỦ SÂN =====
export function OwnerFieldProvider({ children }) {
  const [fields, setFields] = useState([]);
  const [selectedFieldId, setSelectedFieldId] = useState(readStoredFieldId);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Chọn 1 cơ sở trên Field Switcher và lưu lại để F5 không bị nhảy lại cơ sở đầu
  const selectField = useCallback((fieldId) => {
    const nextId = Number(fieldId);
    if (!Number.isInteger(nextId) || nextId <= 0) return;
    setSelectedFieldId(nextId);
    localStorage.setItem(STORAGE_KEY, String(nextId));
  }, []);

  // Tải lại danh sách cơ sở (gọi sau khi tạo cơ sở đầu tiên, sửa thông tin, thêm sân con/bảng giá)
  const reloadFields = useCallback(async (preferredFieldId = null, { showLoading = false } = {}) => {
    if (showLoading) setIsLoading(true);
    setError("");
    try {
      const list = await getOwnerFields();
      const safeList = Array.isArray(list) ? list : [];
      setFields(safeList);

      if (preferredFieldId) {
        const nextId = Number(preferredFieldId);
        setSelectedFieldId(nextId);
        localStorage.setItem(STORAGE_KEY, String(nextId));
      } else if (safeList.length === 0) {
        setSelectedFieldId(null);
        localStorage.removeItem(STORAGE_KEY);
      }
      return safeList;
    } catch (err) {
      setError(err.message || "Không thể tải danh sách sân của bạn.");
      return [];
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  // Tải lần đầu khi vào khu vực /owner/*
  useEffect(() => {
    let isCancelled = false;

    getOwnerFields()
      .then((list) => {
        if (isCancelled) return;
        const safeList = Array.isArray(list) ? list : [];
        setFields(safeList);
        setError("");
        setIsLoading(false);
      })
      .catch((err) => {
        if (isCancelled) return;
        setError(err.message || "Không thể tải danh sách sân của bạn.");
        setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  // Tự chọn đúng cơ sở khớp ID đã lưu, hoặc lùi về cơ sở đầu tiên nếu ID cũ không còn tồn tại
  const selectedField = useMemo(() => {
    if (fields.length === 0) return null;
    return fields.find((f) => f.id === selectedFieldId) || fields[0];
  }, [fields, selectedFieldId]);

  const value = useMemo(
    () => ({
      fields,
      selectedField,
      selectedFieldId: selectedField?.id ?? null,
      isLoading,
      error,
      selectField,
      reloadFields,
    }),
    [fields, selectedField, isLoading, error, selectField, reloadFields]
  );

  return (
    <OwnerFieldContext.Provider value={value}>
      {children}
    </OwnerFieldContext.Provider>
  );
}