import { expect } from "@playwright/test";

export const API_URL = process.env.API_URL || "http://localhost:8080";

// Hàm phụ: đăng nhập trực tiếp qua Modal Đăng nhập trên giao diện thật và chờ lưu JWT token
export async function loginViaModal(page, account, password) {
  if (!account || !password || account.startsWith("DIEN_")) {
    throw new Error("Chưa cấu hình tài khoản trong tests/e2e/.env");
  }

  await page.goto("/home");
  await page.getByRole("button", { name: "Đăng nhập" }).first().click();

  await page.locator("#tai-khoan-dang-nhap").fill(account);
  await page.locator("#mat-khau-dang-nhap").fill(password);
  await page.locator("form:has(#tai-khoan-dang-nhap) button[type='submit']").click();

  // Chờ token được lưu vào localStorage sau hiệu ứng tối thiểu 1000ms của LoginForm
  await expect
    .poll(async () => page.evaluate(() => localStorage.getItem("sporthub_token")), {
      timeout: 12_000,
    })
    .toBeTruthy();
}

// Hàm phụ: tính chuỗi ngày YYYY-MM-DD cách hôm nay một số ngày (days)
export function getDateOffset(days) {
  const d = new Date(Date.now() + days * 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
