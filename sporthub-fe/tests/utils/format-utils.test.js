import { describe, expect, it } from "vitest";
import {
  formatCurrencyVnd,
  formatNumberVi,
  formatShortPrice,
} from "../../src/utils/format-utils.js";

// Bộ unit test Frontend cho tiện ích định dạng số và giá tiền VND (format-utils.js)
describe("format-utils", () => {
  // Kiểm tra formatNumberVi và formatCurrencyVnd: thêm dấu chấm nghìn và hậu tố "đ", xử lý null/undefined về 0
  it("định dạng số và tiền tệ VND theo chuẩn vi-VN", () => {
    expect(formatNumberVi(350000)).toBe("350.000");
    expect(formatNumberVi(null)).toBe("0");
    expect(formatCurrencyVnd(420000)).toBe("420.000đ");
    expect(formatCurrencyVnd(undefined)).toBe("0đ");
  });

  // Kiểm tra formatShortPrice: rút gọn giá tiền sang dạng "350k" và làm tròn đúng
  it("rút gọn giá nghìn đồng và làm tròn đúng", () => {
    expect(formatShortPrice(350000)).toBe("350k");
    expect(formatShortPrice(275600)).toBe("276k");
    expect(formatShortPrice(0)).toBe("0k");
  });
});