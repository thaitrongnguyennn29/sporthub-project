import { CalendarDays, LayoutDashboard, SlidersHorizontal } from "lucide-react";
import DashboardLayout from "../../layouts/dashboard-layout";
import OwnerFieldSwitcher from "./common/owner-field-switcher";

// ===== DANH SÁCH 3 MỤC ĐIỀU HƯỚNG DASHBOARD CHỦ SÂN =====
const OWNER_NAV_ITEMS = [
  { to: "/owner", label: "Tổng quan", icon: LayoutDashboard, end: true },
  { to: "/owner/schedule", label: "Lịch & Đơn đặt", icon: CalendarDays },
  { to: "/owner/field", label: "Quản lý sân", icon: SlidersHorizontal },
];

export default function OwnerLayout() {
  return (
    <DashboardLayout
      brandSubtitle="Kênh Chủ Sân"
      sectionLabel="Quản lý sân"
      navItems={OWNER_NAV_ITEMS}
      sidebarTopSlot={<OwnerFieldSwitcher />}
    />
  );
}
