// Script kiểm tra độ chính xác tìm kiếm tiếng Việt 2 tầng (25 truy vấn chuẩn + 10 truy vấn gõ sai pg_trgm)
// Chạy bằng: node tests/postman/local-scripts/verify-search-accuracy.mjs

const BASE_URL = process.env.BASE_URL || "http://localhost:8080";

// 25 truy vấn chuẩn (kèm kỳ vọng địa danh/ranh giới số)
const STANDARD_QUERIES = [
  { q: "Quận 1", mustMatch: /quận 1(?!\d)|bến nghé|tân định|đa kao|cầu ông lãnh|cô giang|phạm ngũ lão/i, mustNotMatchLegacy: /quận 1[012]/i },
  { q: "Quận1", mustMatch: /quận 1(?!\d)|bến nghé|tân định|đa kao/i, mustNotMatchLegacy: /quận 1[012]/i },
  { q: "Quận 10", mustMatch: /quận 10|hòa hưng|vườn lài|diên hồng/i },
  { q: "Quận 12", mustMatch: /quận 12|thới an|tân thới hiệp|đông hưng thuận|trung mỹ tây/i },
  { q: "Quận 7", mustMatch: /quận 7|tân hưng|tân thuận|tân mỹ|phú thuận/i },
  { q: "Quận 3", mustMatch: /quận 3|bàn cờ|xuân hòa|nhiêu lộc/i },
  { q: "Quận 4", mustMatch: /quận 4|khánh hội|vĩnh hội|xóm chiếu/i },
  { q: "Quận 5", mustMatch: /quận 5|chợ quán|an đông|chợ lớn/i },
  { q: "Quận 6", mustMatch: /quận 6|bình tây|bình tiên|bình phú|phú lâm/i },
  { q: "Quận 8", mustMatch: /quận 8|chánh hưng|phú định|bình đông/i },
  { q: "Thủ Đức", mustMatch: /thủ đức|linh xuân|hiệp bình|tam bình|linh trung|bình thọ|tăng nhơn phú|phước long|cát lái|an khánh/i },
  { q: "ThủĐức", mustMatch: /thủ đức|hiệp bình|linh xuân|bình thọ|tăng nhơn phú|an khánh/i },
  { q: "Tân Bình", mustMatch: /tân bình|tân sơn hòa|tân sơn nhất|bảy hiền|tân hòa|tân sơn/i },
  { q: "TânBình", mustMatch: /tân bình|tân sơn hòa|tân sơn nhất|bảy hiền|tân hòa/i },
  { q: "Bình Thạnh", mustMatch: /bình thạnh|gia định|bình lợi trung|thạnh mỹ tây|bình quới/i },
  { q: "Gò Vấp", mustMatch: /gò vấp|hạnh thông|an nhơn|thông tây hội|an hội/i },
  { q: "Phú Nhuận", mustMatch: /phú nhuận|đức nhuận|cầu kiệu/i },
  { q: "Tân Phú", mustMatch: /tân phú|tây thạnh|tân sơn nhì|phú thọ hòa|phú thạnh/i },
  { q: "Bình Tân", mustMatch: /bình tân|an lạc|bình trị đông|bình hưng hòa|tân tạo/i },
  { q: "Hóc Môn", mustMatch: /hóc môn|bà điểm|xuân thới sơn|đông thạnh/i },
  { q: "Bình Chánh", mustMatch: /bình chánh|vĩnh lộc|tân nhựt|bình lợi|hưng long/i },
  { q: "Nhà Bè", mustMatch: /nhà bè|hiệp phước/i },
  { q: "Chảo Lửa", mustMatch: /chảo lửa/i },
  { q: "Hoa Lư", mustMatch: /hoa lư/i },
  { q: "Thống Nhất", mustMatch: /thống nhất/i },
];

// 10 truy vấn cố tình gõ sai chính tả để kích hoạt Tầng 2 (pg_trgm)
const FUZZY_QUERIES = [
  { q: "chao luo", expectInTop5: /chảo lửa/i },
  { q: "thu dux", expectInTop5: /thủ đức|bình thọ|hiệp bình|linh xuân/i },
  { q: "tan bihn", expectInTop5: /tân bình/i },
  { q: "binh than", expectInTop5: /bình thạnh/i },
  { q: "go vapx", expectInTop5: /gò vấp/i },
  { q: "phu nhua", expectInTop5: /phú nhuận/i },
  { q: "binh tna", expectInTop5: /bình tân/i },
  { q: "tan phuu", expectInTop5: /tân phú/i },
  { q: "hoc monn", expectInTop5: /hóc môn/i },
  { q: "nha bee", expectInTop5: /nhà bè/i },
];

// Hàm phụ: gọi API tìm kiếm sân GET /api/fields?q=... và trả về mảng JSON kết quả
async function search(q) {
  const res = await fetch(`${BASE_URL}/api/fields?q=${encodeURIComponent(q)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status} for q=${q}`);
  return res.json();
}

// Hàm phụ: gộp tên sân, địa chỉ, phường và quận cũ thành 1 chuỗi để kiểm tra từ khóa khớp
function fieldText(f) {
  return `${f.name || ""} ${f.address || ""} ${f.ward || ""} ${f.legacyArea || ""}`;
}

// Hàm chính: chạy lần lượt 25 từ khóa chuẩn (đo Precision@10 + ranh giới Quận 1) và 10 từ gõ sai (tìm mờ pg_trgm)
async function main() {
  console.log(`=== KIỂM TRA ĐỘ CHÍNH XÁC TÌM KIẾM TIẾNG VIỆT 2 TẦNG (${BASE_URL}) ===\n`);

  let totalRelevant = 0;
  let totalTop10 = 0;
  let digitBoundaryViolations = 0;

  for (const tc of STANDARD_QUERIES) {
    const items = await search(tc.q);
    const top10 = items.slice(0, 10);
    let relevant = 0;

    for (const f of top10) {
      const text = fieldText(f);
      if (tc.mustMatch.test(text)) relevant++;
      if (tc.mustNotMatchLegacy && tc.mustNotMatchLegacy.test(f.legacyArea || "")) {
        digitBoundaryViolations++;
      }
    }

    totalRelevant += relevant;
    totalTop10 += top10.length;
    console.log(
      `[Chuẩn] "${tc.q}" -> ${items.length} sân (Top ${top10.length}: ${relevant}/${top10.length} khớp)`
    );
  }

  const precisionAt10 = totalTop10 > 0 ? (totalRelevant / totalTop10) * 100 : 0;

  console.log("\n--- Tầng 2 (pg_trgm tìm mờ cứu lỗi chính tả) ---");
  let fuzzyPassed = 0;
  for (const tc of FUZZY_QUERIES) {
    const items = await search(tc.q);
    const top5 = items.slice(0, 5);
    const hit = top5.some((f) => tc.expectInTop5.test(fieldText(f)));
    if (hit) fuzzyPassed++;
    console.log(`[Mờ] "${tc.q}" -> ${items.length} sân | Top 5 cứu lỗi: ${hit ? "PASS" : "FAIL"}`);
  }

  const fuzzyRate = (fuzzyPassed / FUZZY_QUERIES.length) * 100;

  console.log("\n=== TỔNG KẾT ĐỘ CHÍNH XÁC TÌM KIẾM ===");
  console.log(`- Precision@10 (25 truy vấn chuẩn): ${precisionAt10.toFixed(2)}% (Mục tiêu >= 90%)`);
  console.log(`- Vi phạm ranh giới số (Quận 1 lẫn 10/11/12): ${digitBoundaryViolations} (Mục tiêu = 0)`);
  console.log(`- Tìm mờ pg_trgm (10 truy vấn gõ sai, Top 5): ${fuzzyPassed}/${FUZZY_QUERIES.length} = ${fuzzyRate.toFixed(1)}% (Mục tiêu >= 80%)`);
}

main().catch((err) => {
  console.error("Lỗi chạy: ", err.message);
  process.exit(1);
});
