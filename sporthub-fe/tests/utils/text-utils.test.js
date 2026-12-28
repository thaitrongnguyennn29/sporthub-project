import { describe, expect, it } from "vitest";
import {
  buildFieldPath,
  extractFieldId,
  filterWardOptions,
  getInitials,
  isStrongPassword,
  isValidEmail,
  matchesNormalizedKeyword,
  normalizeVietnameseText,
} from "../../src/utils/text-utils.js";

// Bộ unit test Frontend cho tiện ích chuẩn hóa tiếng Việt, slug URL, avatar, email và mật khẩu (text-utils.js)
describe("text-utils", () => {
  // Kiểm tra normalizeVietnameseText: xóa dấu tiếng Việt, chuyển chữ thường, gom khoảng trắng và tách "Quận1" -> "quan 1"
  it("chuẩn hóa tiếng Việt không dấu, chữ đ và tách số quận/phường", () => {
    expect(normalizeVietnameseText()).toBe("");
    expect(normalizeVietnameseText("   Sân   Bóng Đá   Thủ Đức  ")).toBe(
      "san bong da thu duc"
    );
    expect(normalizeVietnameseText("Quận1")).toBe("quan 1");
    expect(normalizeVietnameseText("Phường12")).toBe("phuong 12");
  });

  // Kiểm tra matchesNormalizedKeyword: khớp từ khóa giữ ranh giới số ("Quận 1" không dính "Quận 10") và hỗ trợ gõ dính
  it("khớp từ khóa có ranh giới số (Quận 1 không dính Quận 10) và hỗ trợ gõ dính", () => {
    expect(matchesNormalizedKeyword("Bến Nghé", "")).toBe(true);
    expect(matchesNormalizedKeyword("Quận 1", "quan 1")).toBe(true);
    expect(matchesNormalizedKeyword("Quận 10", "quan 1")).toBe(false);
    expect(matchesNormalizedKeyword("Sân bóng Tân Bình", "tanbinh")).toBe(true);
    expect(matchesNormalizedKeyword("Bình Tân", "tan binh")).toBe(false);
    expect(matchesNormalizedKeyword("Sân A", "xyz")).toBe(false);
  });

  // Kiểm tra filterWardOptions: lọc danh sách phường theo tên phường mới hoặc tên quận/huyện cũ (legacyArea)
  it("lọc danh sách phường theo tên phường mới hoặc quận cũ (legacyArea)", () => {
    const wards = [
      { ward: "Phường Bến Nghé", legacyArea: "Quận 1" },
      { ward: "Phường 12", legacyArea: "Quận 10" },
      { ward: "Phường Linh Trung", legacyArea: "Thủ Đức" },
    ];

    expect(filterWardOptions(wards, "")).toHaveLength(3);
    expect(filterWardOptions(wards, "Quận 1")).toEqual([wards[0]]);
    expect(filterWardOptions(wards, "LinhTrung")).toEqual([wards[2]]);
  });

  // Kiểm tra buildFieldPath và extractFieldId: tạo đường dẫn thân thiện SEO (slug-id) và tách lại ID sân
  it("tạo slug đường dẫn sân và tách lại ID từ cả link mới lẫn link cũ", () => {
    expect(buildFieldPath(null)).toBe("/fields");
    expect(buildFieldPath({ id: 12, name: "Sân bóng Chảo Lửa" })).toBe(
      "/fields/san-bong-chao-lua-12"
    );
    expect(buildFieldPath({ id: 5, name: "!!!" })).toBe("/fields/5");

    expect(extractFieldId("")).toBe("");
    expect(extractFieldId("12")).toBe("12");
    expect(extractFieldId("san-bong-chao-lua-12")).toBe("12");
    expect(extractFieldId("slug-khong-co-id")).toBe("slug-khong-co-id");
  });

  // Kiểm tra getInitials: rút gọn họ tên thành 2 chữ cái viết tắt để hiển thị trên vòng tròn avatar
  it("lấy 2 ký tự đại diện avatar từ họ tên", () => {
    expect(getInitials("Nguyễn Văn An")).toBe("NA");
    expect(getInitials("Admin")).toBe("AD");
    expect(getInitials("   ")).toBe("U");
    expect(getInitials("", "SH")).toBe("SH");
  });

  // Kiểm tra isValidEmail: xác thực định dạng email hợp lệ và từ chối chuỗi sai cấu trúc/quá dài
  it("kiểm tra định dạng email tuyến tính an toàn", () => {
    expect(isValidEmail("player@sporthub.vn")).toBe(true);
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("khong-co-acong.vn")).toBe(false);
    expect(isValidEmail("a@@sporthub.vn")).toBe(false);
    expect(isValidEmail("a b@sporthub.vn")).toBe(false);
    expect(isValidEmail("a@localhost")).toBe(false);
    expect(isValidEmail("a@domain.")).toBe(false);
    expect(isValidEmail(`${"a".repeat(250)}@b.vn`)).toBe(false);
  });

  // Kiểm tra isStrongPassword: bắt buộc mật khẩu 8–100 ký tự gồm chữ hoa, chữ thường và chữ số
  it("kiểm tra chính sách mật khẩu mạnh (8–100 ký tự, hoa + thường + số)", () => {
    expect(isStrongPassword("Sporthub1")).toBe(true);
    expect(isStrongPassword("Short1A")).toBe(false);
    expect(isStrongPassword("alllowercase1")).toBe(false);
    expect(isStrongPassword("ALLUPPERCASE1")).toBe(false);
    expect(isStrongPassword("NoDigitsHere")).toBe(false);
    expect(isStrongPassword(`Aa1${"x".repeat(100)}`)).toBe(false);
    expect(isStrongPassword(12345678)).toBe(false);
  });
});