import { describe, expect, it } from "vitest";
import {
  MAX_BOOKING_DATE,
  TODAY_DATE,
  addDaysToDateString,
} from "../../src/utils/datetime-utils.js";
import {
  buildFieldSearchParams,
  readFieldSearchParams,
} from "../../src/utils/search-params.js";

// Bộ unit test Frontend cho tiện ích đọc/ghi bộ lọc tìm kiếm lên thanh địa chỉ URL (search-params.js)
describe("search-params", () => {
  // Kiểm tra buildFieldSearchParams: đóng gói đủ từ khóa, phường, ngày, giờ, loại sân, trang, sắp xếp và bỏ khoảng trắng thừa
  it("tạo URLSearchParams đầy đủ và loại bỏ giá trị rỗng / khoảng trắng thừa", () => {
    const validDate = addDaysToDateString(TODAY_DATE, 2);
    const params = buildFieldSearchParams({
      fieldName: "  Chảo Lửa ",
      wards: ["Phường 1", "  ", "Phường 2"],
      playDate: validDate,
      startTime: "18:00",
      fieldTypes: ["5", "7"],
      page: 2,
      sort: " price_asc ",
    });

    expect(params.get("q")).toBe("Chảo Lửa");
    expect(params.getAll("ward")).toEqual(["Phường 1", "Phường 2"]);
    expect(params.get("date")).toBe(validDate);
    expect(params.get("time")).toBe("18:00");
    expect(params.getAll("type")).toEqual(["5", "7"]);
    expect(params.get("page")).toBe("2");
    expect(params.get("sort")).toBe("price_asc");
  });

  // Kiểm tra buildFieldSearchParams: không gắn date khi là hôm nay và không gắn page <= 1 để URL gọn sạch
  it("lược bỏ date mặc định (hôm nay), page <= 1 và hỗ trợ ward dạng chuỗi đơn", () => {
    const params = buildFieldSearchParams({
      ward: "Bến Nghé",
      playDate: TODAY_DATE,
      page: 1,
      sort: "   ",
    });

    expect(params.getAll("ward")).toEqual(["Bến Nghé"]);
    expect(params.get("date")).toBeNull();
    expect(params.get("page")).toBeNull();
    expect(params.get("sort")).toBeNull();
  });

  // Kiểm tra readFieldSearchParams: đọc ngược các tham số từ URL thành object bộ lọc cho giao diện
  it("đọc lại đầy đủ tiêu chí hợp lệ từ URLSearchParams", () => {
    const validDate = addDaysToDateString(TODAY_DATE, 3);
    const params = new URLSearchParams(
      `q=Thu+Duc&ward=Linh+Trung&ward=Hiep+Binh&date=${validDate}&time=19:30&type=7&page=3&sort=rating`
    );

    expect(readFieldSearchParams(params)).toEqual({
      fieldName: "Thu Duc",
      wards: ["Linh Trung", "Hiep Binh"],
      playDate: validDate,
      startTime: "19:30",
      fieldTypes: ["7"],
      page: 3,
      sort: "rating",
    });
  });

  // Kiểm tra readFieldSearchParams: loại bỏ ngày quá khứ hoặc quá +7 ngày và đưa số trang sai về 1
  it("chặn ngày ngoài khung [hôm nay, +7 ngày] và đưa page không hợp lệ về 1", () => {
    const yesterday = addDaysToDateString(TODAY_DATE, -1);
    const tooFar = addDaysToDateString(MAX_BOOKING_DATE, 1);

    const pastResult = readFieldSearchParams(
      new URLSearchParams(`date=${yesterday}&page=0`)
    );
    const futureResult = readFieldSearchParams(
      new URLSearchParams(`date=${tooFar}&page=abc`)
    );

    expect(pastResult.playDate).toBe("");
    expect(pastResult.page).toBe(1);
    expect(futureResult.playDate).toBe("");
    expect(futureResult.page).toBe(1);
  });
});