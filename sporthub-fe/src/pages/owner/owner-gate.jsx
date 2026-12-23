import { AlertCircle, Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Button from "../../components/ui/button";
import { OwnerFieldProvider } from "../../contexts/owner-field-context";
import { useOwnerField } from "../../hooks/use-owner-field";

// ===== 1. CỔNG PHÂN LUỒNG: 0 SÂN -> /owner/onboarding | >= 1 SÂN -> DASHBOARD =====
function OwnerGateShell() {
  const { pathname } = useLocation();
  const { fields, isLoading, error, reloadFields } = useOwnerField();

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-page p-6 text-ink-muted">
        <Loader2
          className="size-8 animate-spin text-emerald"
          aria-hidden="true"
        />
        <p className="font-body text-sm font-medium">
          Đang tải danh sách sân của bạn...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-page p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
          <AlertCircle
            className="mx-auto size-10 text-red-500"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-heading text-xl font-bold text-forest">
            Không tải được dữ liệu sân
          </h2>
          <p className="mt-1.5 font-body text-sm text-ink-muted">{error}</p>
          <div className="mt-5">
            <Button size="sm" onClick={() => reloadFields(null, { showLoading: true })}>
              Thử lại
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const isOnboardingPath = pathname === "/owner/onboarding";

  // Chưa có sân -> luôn đẩy sang trang khởi tạo độc lập (không vào Dashboard)
  if (fields.length === 0 && !isOnboardingPath) {
    return <Navigate to="/owner/onboarding" replace />;
  }

  // Đã có sân mà đứng ở /owner/onboarding -> đẩy sang /owner/field (nếu mới tạo chưa có sân con) hoặc /owner
  if (fields.length > 0 && isOnboardingPath) {
    const targetPath =
      fields[0].totalSubFields === 0 ? "/owner/field" : "/owner";
    return <Navigate to={targetPath} replace />;
  }

  return <Outlet />;
}

// ===== 2. BỌC CHUNG 1 PROVIDER ĐỂ KHÔNG GỌI LẶP /api/owner/fields =====
export default function OwnerGate() {
  return (
    <OwnerFieldProvider>
      <OwnerGateShell />
    </OwnerFieldProvider>
  );
}
