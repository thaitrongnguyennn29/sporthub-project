// ===== 1. CHUẨN HÓA CHUỖI TIẾNG VIỆT KHÔNG DẤU =====
export function normalizeVietnameseText(value = "") {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .replace(/\b(quan|phuong)(\d+)\b/g, "$1 $2");
}

function trimEdgeChar(value, char) {
  let start = 0;
  let end = value.length;
  while (start < end && value[start] === char) start += 1;
  while (end > start && value[end - 1] === char) end -= 1;
  return value.slice(start, end);
}

// ===== 2. KHỚP TỪ KHÓA (CHẶN DÍNH SỐ PHÍA SAU KHI TỪ KHÓA KẾT THÚC BẰNG SỐ) =====
export function matchesNormalizedKeyword(rawText = "", normalizedKeyword = "") {
  if (!normalizedKeyword) return true;
  const normalizedText = normalizeVietnameseText(rawText);

  if (/\d$/.test(normalizedKeyword)) {
    const escaped = normalizedKeyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|[^\\p{L}\\d])${escaped}(?:$|[^\\d])`, "u").test(normalizedText);
  }

  if (normalizedText.includes(normalizedKeyword)) {
    return true;
  }

  // Hỗ trợ gõ dính không dấu cách (vd: "TânBình", "ThủĐức", "TânPhú", "BìnhTân")
  if (!normalizedKeyword.includes(" ") && normalizedKeyword.length >= 4) {
    return normalizedText.replace(/\s+/g, "").includes(normalizedKeyword);
  }

  return false;
}

// ===== 3. LỌC DANH SÁCH PHƯỜNG THEO TÊN PHƯỜNG HOẶC QUẬN CŨ (LEGACY AREA) =====
export function filterWardOptions(wardOptions = [], rawKeyword = "") {
  const keyword = normalizeVietnameseText(rawKeyword);
  if (!keyword) return wardOptions;

  return wardOptions.filter(
    (item) =>
      matchesNormalizedKeyword(item.ward, keyword) ||
      matchesNormalizedKeyword(item.legacyArea, keyword)
  );
}

// ===== 4. TẠO ĐƯỜNG DẪN CHO SÂN BÓNG (/fields/ten-san-1) & TÁCH LẠI ID =====
export function buildFieldPath(field) {
  if (!field || !field.id) return "/fields";

  const slug = trimEdgeChar(
    normalizeVietnameseText(field.name || "").replace(/[^a-z0-9]+/g, "-"),
    "-"
  );

  if (!slug) {
    return `/fields/${field.id}`;
  }
  return `/fields/${slug}-${field.id}`;
}

export function extractFieldId(fieldParam = "") {
  const cleanParam = String(fieldParam).trim();
  if (!cleanParam) return "";

  // Link cũ chỉ có số (VD: /fields/1)
  if (/^\d+$/.test(cleanParam)) {
    return cleanParam;
  }

  // Link mới có tên sân + ID ở cuối (VD: /fields/san-bong-chao-lua-1 -> "1")
  const match = cleanParam.match(/-(\d+)$/);
  if (match) {
    return match[1];
  }
  return cleanParam;
}

// ===== 5. LẤY 2 CHỮ CÁI ĐẦU LÀM AVATAR TỪ HỌ TÊN =====
export function getInitials(fullName = "", fallback = "U") {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback;
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

// ===== 6. KIỂM TRA ĐỊNH DẠNG EMAIL AN TOÀN (TUYẾN TÍNH, KHÔNG BACKTRACKING) =====
export function isValidEmail(rawEmail = "") {
  const email = String(rawEmail).trim();
  if (!email || email.length > 254 || /\s/.test(email)) {
    return false;
  }

  const atIndex = email.indexOf("@");
  if (atIndex <= 0 || atIndex !== email.lastIndexOf("@")) {
    return false;
  }

  const domain = email.slice(atIndex + 1);
  const dotIndex = domain.lastIndexOf(".");
  return dotIndex > 0 && dotIndex < domain.length - 1;
}

// ===== 7. KIỂM TRA MẬT KHẨU MẠNH (TỐI THIỂU 8 KÝ TỰ, CÓ CHỮ HOA, CHỮ THƯỜNG VÀ CHỮ SỐ) =====
export const STRONG_PASSWORD_MESSAGE =
  "Mật khẩu phải từ 8 ký tự, gồm ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số.";

export function isStrongPassword(password = "") {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    password.length <= 100 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password)
  );
}