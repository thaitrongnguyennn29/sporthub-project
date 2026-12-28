import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getBookingStatusMeta,
  getPaymentStatusMeta,
  getPlayerCancelState,
  getTransactionAmounts,
  getTransactionStatusMeta,
} from "../../src/utils/booking-status.js";

// Bộ unit test Frontend cho tiện ích hiển thị trạng thái đơn đặt sân, thanh toán và chính sách hủy (booking-status.js)
describe("booking-status", () => {
  // Chạy trước mỗi ca test: cố định đồng hồ giả ở 12:00 ngày 28/12/2026 để tính mốc 3 giờ ổn định
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 28, 12, 0, 0));
  });

  // Chạy sau mỗi ca test: khôi phục đồng hồ thật của máy
  afterEach(() => {
    vi.useRealTimers();
  });

  // Kiểm tra getBookingStatusMeta: ánh xạ 4 trạng thái đơn sang nhãn tiếng Việt và màu badge
  it("trả đúng nhãn và tone màu cho trạng thái đơn đặt sân", () => {
    expect(getBookingStatusMeta("PENDING")).toEqual({
      label: "Chờ thanh toán",
      tone: "warning",
    });
    expect(getBookingStatusMeta("CONFIRMED")).toEqual({
      label: "Đã xác nhận",
      tone: "success",
    });
    expect(getBookingStatusMeta("CANCELLED")).toEqual({
      label: "Đã hủy",
      tone: "danger",
    });
    expect(getBookingStatusMeta("EXPIRED")).toEqual({
      label: "Hết hạn giữ chỗ",
      tone: "neutral",
    });
  });

  // Kiểm tra getPaymentStatusMeta: hiển thị đúng nhãn thanh toán (toàn bộ, cọc, tại sân, chưa thanh toán)
  it("trả đúng nhãn và tone màu cho trạng thái thanh toán", () => {
    expect(getPaymentStatusMeta("PAID", "BANK_TRANSFER")).toEqual({
      label: "Đã thanh toán toàn bộ",
      tone: "success",
    });
    expect(getPaymentStatusMeta("PARTIALLY_PAID", "BANK_TRANSFER")).toEqual({
      label: "Đã thanh toán cọc",
      tone: "gold",
    });
    expect(getPaymentStatusMeta("UNPAID", "PAY_LATER")).toEqual({
      label: "Thanh toán tại sân",
      tone: "neutral",
    });
    expect(getPaymentStatusMeta("UNPAID", "BANK_TRANSFER")).toEqual({
      label: "Chưa thanh toán",
      tone: "neutral",
    });
  });

  // Kiểm tra getPlayerCancelState: ẩn nút hủy khi đơn null, chưa xác nhận hoặc đã qua giờ đá
  it("không cho hủy khi đơn chưa CONFIRMED hoặc đã qua giờ đá", () => {
    expect(getPlayerCancelState(null)).toEqual({ mode: "NONE", reason: "" });
    expect(
      getPlayerCancelState({
        status: "PENDING",
        bookingDate: "2026-12-28",
        startTime: "18:00",
      })
    ).toEqual({ mode: "NONE", reason: "" });
    expect(
      getPlayerCancelState({
        status: "CONFIRMED",
        bookingDate: "2026-12-28",
        startTime: "11:00",
        paymentMethod: "PAY_LATER",
        paymentStatus: "UNPAID",
        paidAmount: 0,
      })
    ).toEqual({ mode: "NONE", reason: "" });
  });

  // Kiểm tra getPlayerCancelState: đơn trả sau trước >= 3 giờ được hủy; sát giờ (< 3 giờ) hoặc đã cọc phải gọi chủ sân
  it("áp đúng chính sách hủy đơn trả sau (>= 3 giờ được hủy, < 3 giờ hoặc đã cọc phải liên hệ sân)", () => {
    const canCancel = getPlayerCancelState({
      status: "CONFIRMED",
      bookingDate: "2026-12-28",
      startTime: "15:00",
      paymentMethod: "PAY_LATER",
      paymentStatus: "UNPAID",
      paidAmount: 0,
    });
    expect(canCancel.mode).toBe("CAN_CANCEL");

    const tooClose = getPlayerCancelState({
      status: "CONFIRMED",
      bookingDate: "2026-12-28",
      startTime: "14:30",
      paymentMethod: "PAY_LATER",
      paymentStatus: "UNPAID",
      paidAmount: 0,
    });
    expect(tooClose.mode).toBe("CONTACT_OWNER");

    const alreadyDeposited = getPlayerCancelState({
      status: "CONFIRMED",
      bookingDate: "2026-12-28",
      startTime: "18:00",
      paymentMethod: "BANK_TRANSFER",
      paymentStatus: "PARTIALLY_PAID",
      paidAmount: 100000,
    });
    expect(alreadyDeposited.mode).toBe("CONTACT_OWNER");
  });

  // Kiểm tra getTransactionStatusMeta: phân loại nhãn đối soát giao dịch VietQR (hợp lệ, chuyển dư, chuyển thiếu, sai mã...)
  it("phân loại đúng 5 trạng thái đối soát giao dịch VietQR (gồm OVERPAID)", () => {
    expect(getTransactionStatusMeta("CONFIRMED", true)).toEqual({
      label: "Chuyển dư tiền",
      tone: "warning",
    });
    expect(getTransactionStatusMeta("CONFIRMED", false)).toEqual({
      label: "Hợp lệ",
      tone: "success",
    });
    expect(getTransactionStatusMeta("INSUFFICIENT_AMOUNT", false)).toEqual({
      label: "Chuyển thiếu tiền",
      tone: "danger",
    });
    expect(getTransactionStatusMeta("BOOKING_NOT_FOUND", false)).toEqual({
      label: "Sai mã đơn",
      tone: "danger",
    });
    expect(getTransactionStatusMeta("BOOKING_NOT_PENDING", false)).toEqual({
      label: "Đơn đã đóng / Hết hạn",
      tone: "warning",
    });
    expect(getTransactionStatusMeta("", false)).toEqual({
      label: "Không rõ",
      tone: "neutral",
    });
  });

  // Kiểm tra getTransactionAmounts: tính số tiền chênh lệch khi khách chuyển dư hoặc chuyển thiếu cọc
  it("tính đúng tiền chênh lệch chuyển dư và chuyển thiếu", () => {
    expect(getTransactionAmounts(null)).toEqual({
      overpaidDiff: 0,
      shortfallDiff: 0,
    });
    expect(
      getTransactionAmounts({
        status: "CONFIRMED",
        isOverpaid: true,
        amount: 500000,
        bookingTotalAmount: 350000,
      })
    ).toEqual({ overpaidDiff: 150000, shortfallDiff: 0 });
    expect(
      getTransactionAmounts({
        status: "INSUFFICIENT_AMOUNT",
        isOverpaid: false,
        amount: 80000,
        bookingDepositAmount: 120000,
      })
    ).toEqual({ overpaidDiff: 0, shortfallDiff: 40000 });
  });
});