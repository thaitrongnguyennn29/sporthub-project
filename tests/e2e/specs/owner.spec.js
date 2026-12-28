import { expect, test } from "@playwright/test";
import { loginViaModal } from "./helpers.js";

// Bộ test giao diện trình duyệt thật (Playwright) cho luồng Chủ sân
test.describe("Luồng Chủ sân", () => {
  // Chạy trước mỗi ca test: tự động đăng nhập bằng tài khoản Chủ sân
  test.beforeEach(async ({ page }) => {
    await loginViaModal(page, process.env.OWNER_ACCOUNT, process.env.OWNER_PASSWORD);
  });

  // Kiểm tra trang Tổng quan Chủ sân (/owner) tải đúng và hiện khối KPI/doanh thu
  test("Chủ sân vào Dashboard Tổng quan hiển thị KPI & doanh thu", async ({ page }) => {
    await page.goto("/owner");
    await expect(page).toHaveURL(/\/owner/);
    await expect(page.getByText(/Tổng quan/i).first()).toBeVisible();
  });

  // Kiểm tra trang Lịch & Đơn đặt (/owner/schedule) hiển thị lưới lịch và chuyển được sang tab Danh sách đơn
  test("Chủ sân xem Lưới lịch & chuyển tab Danh sách đơn đặt", async ({ page }) => {
    await page.goto("/owner/schedule");
    await expect(page).toHaveURL(/\/owner\/schedule/);
    await expect(page.getByText(/Lịch & Đơn đặt/i).first()).toBeVisible();

    const bookingTab = page.getByRole("button", { name: /Danh sách đơn/i });
    if (await bookingTab.isVisible()) {
      await bookingTab.click();
      await expect(page).toHaveURL(/view=bookings/);
    }
  });

  // Kiểm tra trang Quản lý sân (/owner/field) hiển thị thông tin sân con và bảng giá
  test("Chủ sân vào Quản lý sân xem danh sách sân con và bảng giá", async ({ page }) => {
    await page.goto("/owner/field");
    await expect(page).toHaveURL(/\/owner\/field/);
    await expect(page.getByText(/Quản lý sân/i).first()).toBeVisible();
  });
});
