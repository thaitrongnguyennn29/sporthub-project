import { useEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import MainLayout from "./layouts/main-layout";
import HomePage from "./pages/home/home";
import SearchResultsPage from "./pages/search-results/search-results";
import FieldDetailPage from "./pages/field-detail/field-detail";
import BookingPage from "./pages/booking/booking";
import BookingOrderPage from "./pages/booking/booking-order";
import MyBookingsPage from "./pages/my-bookings/my-bookings";
import ProfilePage from "./pages/profile/profile";
import RequireAuthGate from "./components/auth/require-auth-gate";
import AdminLayout from "./pages/admin/admin-layout";
import AdminOverviewPage from "./pages/admin/admin-overview";
import AdminUsersPage from "./pages/admin/admin-users";
import AdminFieldsPage from "./pages/admin/admin-fields";
import AdminTransactionsPage from "./pages/admin/admin-transactions";
import AdminSupportPage from "./pages/admin/admin-support";
import OwnerGate from "./pages/owner/owner-gate";
import OwnerOnboardingPage from "./pages/owner/onboarding/owner-onboarding";
import OwnerLayout from "./pages/owner/owner-layout";
import OwnerFieldPage from "./pages/owner/field/owner-field";
import OwnerOverviewPage from "./pages/owner/overview/owner-overview";
import OwnerSchedulePage from "./pages/owner/schedule/owner-schedule";
import { AuthProvider } from "./contexts/auth-context";

function ScrollToLocation() {
  const { pathname, hash } = useLocation();
  const prevPathnameRef = useRef(pathname);

  useEffect(() => {
    const isSamePage = prevPathnameRef.current === pathname;
    prevPathnameRef.current = pathname;

    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }

    window.scrollTo({
      top: 0,
      behavior: isSamePage ? "smooth" : "auto",
    });
  }, [pathname, hash]);

  return null;
}

function App() {
  return (
    <AuthProvider>
      <ScrollToLocation />
      <Routes>
        {/* ===== 1. CÁC TRANG CÔNG KHAI & NGƯỜI CHƠI (CÓ NAVBAR + FOOTER) ===== */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/fields" element={<SearchResultsPage />} />
          <Route path="/fields/:fieldSlug" element={<FieldDetailPage />} />
          <Route path="/booking" element={<BookingPage />}>
            <Route index element={null} />
            <Route path="info" element={null} />
            <Route path="confirm" element={null} />
          </Route>
          <Route path="/booking/:bookingCode" element={<BookingOrderPage />} />
          <Route path="/my-bookings" element={<MyBookingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* ===== 2. KHU VỰC QUẢN TRỊ VIÊN ===== */}
        <Route
          path="/admin"
          element={
            <RequireAuthGate allowedRoles={["ADMIN"]}>
              <AdminLayout />
            </RequireAuthGate>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="fields" element={<AdminFieldsPage />} />
          <Route path="transactions" element={<AdminTransactionsPage />} />
          <Route path="support" element={<AdminSupportPage />} />
        </Route>

        {/* ===== 3. KHU VỰC CHỦ SÂN ===== */}
        <Route
          path="/owner"
          element={
            <RequireAuthGate allowedRoles={["FIELD_OWNER"]}>
              <OwnerGate />
            </RequireAuthGate>
          }
        >
          {/* 3A. Luồng khởi tạo sân đầu tiên (0 sân -> không có Sidebar Dashboard) */}
          <Route path="onboarding" element={<OwnerOnboardingPage />} />

          {/* 3B. Dashboard quản lý (chỉ vào khi đã có >= 1 sân) */}
          <Route element={<OwnerLayout />}>
            <Route index element={<OwnerOverviewPage />} />
            <Route path="schedule" element={<OwnerSchedulePage />} />
            <Route path="field" element={<OwnerFieldPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
