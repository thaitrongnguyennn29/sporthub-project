import { expect, test } from "@playwright/test";
import { loginViaModal } from "./helpers.js";

// Bộ test giao diện trình duyệt thật (Playwright) cho luồng Quản trị viên
test.describe("Luồng Quản trị viên", () => {
  // Chạy trước mỗi ca test: tự động đăng nhập bằng tài khoản Admin
  test.beforeEach(async ({ page }) => {
    await loginViaModal(page, process.env.ADMIN_ACCOUNT, process.env.ADMIN_PASSWORD);
  });

  // Kiểm tra Admin mở được 3 trang chính: Tổng quan (/admin), Tài khoản (/admin/users) và Sân bóng (/admin/fields)
  test("Admin truy cập Tổng quan, Tài khoản và Danh sách sân bóng", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText(/Tổng quan/i).first()).toBeVisible();

    await page.goto("/admin/users");
    await expect(page.getByText(/Tài khoản/i).first()).toBeVisible();

    await page.goto("/admin/fields");
    await expect(page.getByText(/Sân bóng|Quản lý sân/i).first()).toBeVisible();
  });

  // Kiểm tra Admin lọc giao dịch QR bất thường ("Chuyển dư tiền" -> status=OVERPAID) và mở trang Hỗ trợ
  test("Admin kiểm tra Đối soát giao dịch QR (lọc Chuyển dư tiền) và Hỗ trợ", async ({ page }) => {
    await page.goto("/admin/transactions");
    await expect(page.getByText(/Đối soát giao dịch QR/i).first()).toBeVisible();
    await expect(page.getByRole("tab", { name: /Cần đối soát/i })).toBeVisible();

    await page.getByLabel("Lọc chi tiết loại bất thường").click();
    await page.getByRole("option", { name: /Chuyển dư tiền/i }).click();
    await expect(page).toHaveURL(/status=OVERPAID/);

    await page.goto("/admin/support");
    await expect(page.getByText(/Hỗ trợ/i).first()).toBeVisible();
  });
});
