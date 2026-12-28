import { expect, test } from "@playwright/test";
import { API_URL, getDateOffset, loginViaModal } from "./helpers.js";

// Bộ test giao diện trình duyệt thật (Playwright) cho luồng Người chơi
test.describe("Luồng Người chơi", () => {
  // Kiểm tra vào Trang chủ có tiêu đề và tìm sân với từ khóa "Thủ Đức" ra thẻ sân có nút Đặt sân
  test("Trang chủ hiển thị sân nổi bật và tìm kiếm sân theo từ khóa", async ({ page }) => {
    await page.goto("/home");
    await expect(page.getByRole("heading").first()).toBeVisible();

    await page.goto("/fields?q=Th%E1%BB%A7%20%C4%90%E1%BB%A9c");
    await expect(page).toHaveURL(/\/fields\?q=/);
    await expect(
      page.locator("article").getByRole("button", { name: "Đặt sân" }).first()
    ).toBeVisible();
  });

  // Kiểm tra bấm Đặt sân từ danh sách sẽ mở đúng trang chi tiết sân và hiện bảng lịch trống
  test("Mở chi tiết sân hiển thị bảng lịch trống theo ngày", async ({ page }) => {
    await page.goto("/fields");
    const firstBookBtn = page
      .locator("article")
      .getByRole("button", { name: "Đặt sân" })
      .first();
    await expect(firstBookBtn).toBeVisible();
    await firstBookBtn.click();

    await expect(page).toHaveURL(/\/fields\/.+/);
    await expect(page.getByText(/Hôm nay/i).first()).toBeVisible();
  });

  // Kiểm tra nhập sai tài khoản/mật khẩu trong Modal đăng nhập phải hiện khung báo lỗi
  test("Modal đăng nhập từ chối mật khẩu sai và báo lỗi rõ nghĩa", async ({ page }) => {
    await page.goto("/home");
    await page.getByRole("button", { name: "Đăng nhập" }).first().click();

    await page.locator("#tai-khoan-dang-nhap").fill("tai_khoan_khong_ton_tai_xyz");
    await page.locator("#mat-khau-dang-nhap").fill("SaiMatKhau1");
    await page.locator("form:has(#tai-khoan-dang-nhap) button[type='submit']").click();

    await expect(page.locator("[role='alert']")).toBeVisible();
  });

  // Kiểm tra Người chơi đăng nhập, thấy đơn đặt trong Lịch sử (/my-bookings), tự hủy dọn đơn và vào Hồ sơ (/profile)
  test("Người chơi đăng nhập, xem Lịch sử đặt sân và Hồ sơ cá nhân", async ({ page }) => {
    await loginViaModal(page, process.env.PLAYER_ACCOUNT, process.env.PLAYER_PASSWORD);

    // Tạo 1 đơn trả sau qua API cùng phiên tài khoản để kiểm chứng hiển thị & nút Hủy trên /my-bookings
    const token = await page.evaluate(() => localStorage.getItem("sporthub_token"));
    const bookingDate = getDateOffset(3);

    const fieldsRes = await page.request.get(`${API_URL}/api/fields`);
    const fields = await fieldsRes.json();
    let createdCode = null;

    for (const f of fields.slice(0, 10)) {
      const schedRes = await page.request.get(`${API_URL}/api/fields/${f.id}/schedule?date=${bookingDate}`);
      const sched = await schedRes.json();
      for (const g of sched.groups || []) {
        for (const sf of g.subFields || []) {
          const idx = (g.slots || []).findIndex(
            (slot, i) => sf.statuses[i] === "AVAILABLE" && slot.allowPayLater
          );
          if (idx !== -1) {
            const createRes = await page.request.post(`${API_URL}/api/bookings`, {
              headers: { Authorization: `Bearer ${token}` },
              data: {
                subFieldId: sf.id,
                pricingRuleId: g.slots[idx].id,
                bookingDate,
                customerName: "Playwright E2E Player",
                customerPhone: "0901234567",
              },
            });
            if (createRes.status() === 201) {
              const created = await createRes.json();
              await page.request.post(`${API_URL}/api/bookings/${created.bookingCode}/confirm`, {
                headers: { Authorization: `Bearer ${token}` },
                data: { paymentMethod: "PAY_LATER" },
              });
              createdCode = created.bookingCode;
              break;
            }
          }
        }
        if (createdCode) break;
      }
      if (createdCode) break;
    }

    expect(createdCode).toBeTruthy();

    await page.goto("/my-bookings");
    await expect(page.getByText(createdCode)).toBeVisible();

    // Dọn đơn test bằng API hủy để giữ sạch DB
    await page.request.post(`${API_URL}/api/bookings/${createdCode}/cancel`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    await page.goto("/profile");
    await expect(page.getByRole("heading").first()).toBeVisible();
  });

  // Kiểm tra khung màn hình điện thoại (390x844) không bị tràn thanh cuộn ngang ở Trang chủ và Tìm kiếm
  test("Bố cục Mobile 390x844 không tràn ngang ở Trang chủ và Tìm kiếm", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const path of ["/home", "/fields"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `Trang ${path} bị tràn ngang trên Mobile`).toBe(false);
    }
  });
});
