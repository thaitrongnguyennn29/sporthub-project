import { Building2, LayoutDashboard, MessageSquareText, ReceiptText, Users } from "lucide-react";
import DashboardLayout from "../../layouts/dashboard-layout";

// ===== DANH SÁCH MỤC ĐIỀU HƯỚNG KHU VỰC QUẢN TRỊ =====
const ADMIN_NAV_ITEMS = [
  { to: "/admin", label: "Tổng quan", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Tài khoản", icon: Users },
  { to: "/admin/fields", label: "Sân bóng", icon: Building2 },
  { to: "/admin/transactions", label: "Giao dịch QR", icon: ReceiptText },
  { to: "/admin/support", label: "Hỗ trợ", icon: MessageSquareText },
];

export default function AdminLayout() {
  return (
    <DashboardLayout
      brandSubtitle="Quản trị hệ thống"
      navItems={ADMIN_NAV_ITEMS}
    />
  );
}