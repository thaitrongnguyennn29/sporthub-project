import { afterEach, describe, expect, it, vi } from "vitest";
import {
  TODAY_DATE,
  addDaysToDateString,
  buildMonthCalendar,
  formatClockTimeVi,
  formatDateTimeVi,
  formatMinutesToTime,
  formatScheduleDurationLabel,
  formatShortDate,
  formatSlotTimeRange,
  formatWeekdayAndDate,
  getDayOfWeek,
  getShortWeekdayLabel,
  getSlotDurationMinutes,
  getUniqueSlotDurations,
  isAtLeastHoursBeforeSlot,
  isUpcomingSlot,
  parseTimeToMinutes,
} from "../../src/utils/datetime-utils.js";

// Bộ unit test Frontend cho tiện ích xử lý ngày, giờ, lịch tháng và khung ca đá (datetime-utils.js)
describe("datetime-utils", () => {
  // Chạy sau mỗi ca test: khôi phục đồng hồ thật nếu test có dùng đồng hồ giả
  afterEach(() => {
    vi.useRealTimers();
  });

  // Kiểm tra getDayOfWeek, formatShortDate, formatWeekdayAndDate: tính thứ và định dạng dd/MM/yyyy
  it("tính đúng thứ trong tuần và định dạng chuỗi ngày tiếng Việt", () => {
    expect(getDayOfWeek(2026, 12, 27)).toBe(0);
    expect(getDayOfWeek(2026, 12, 28)).toBe(1);
    expect(getDayOfWeek(2026, 1, 15)).toBe(4);

    expect(formatShortDate("2026-12-28")).toBe("28/12/2026");
    expect(formatShortDate("")).toBe("");
    expect(formatWeekdayAndDate("2026-12-27")).toBe("Chủ nhật, 27/12/2026");
    expect(formatWeekdayAndDate("2026-12-28")).toBe("Thứ 2, 28/12/2026");
    expect(formatWeekdayAndDate("")).toBe("");
  });

  // Kiểm tra buildMonthCalendar: dựng bảng lịch 7 cột cho tháng 2 năm nhuận (29 ngày), năm thường (28 ngày) và giao năm
  it("dựng lưới lịch tháng 7 cột chuẩn cho năm nhuận, năm thường, tháng 1 và tháng 12", () => {
    const febLeap = buildMonthCalendar(2028, 2);
    expect(febLeap.filter((c) => c.isCurrentMonth)).toHaveLength(29);
    expect(febLeap.length % 7).toBe(0);

    const febNormal = buildMonthCalendar(2026, 2);
    expect(febNormal.filter((c) => c.isCurrentMonth)).toHaveLength(28);

    const apr = buildMonthCalendar(2026, 4);
    expect(apr.filter((c) => c.isCurrentMonth)).toHaveLength(30);

    const jan = buildMonthCalendar(2026, 1);
    expect(jan[0].dateString.startsWith("2025-12-")).toBe(true);
    expect(jan.at(-1).dateString.startsWith("2026-02-")).toBe(true);

    const dec = buildMonthCalendar(2026, 12);
    expect(dec.at(-1).dateString.startsWith("2027-01-")).toBe(true);
  });

  // Kiểm tra addDaysToDateString và getShortWeekdayLabel: cộng ngày qua năm mới và đổi sang nhãn "Hôm nay", "Thứ 2"...
  it("cộng ngày qua ranh giới năm và trả nhãn thứ ngắn gọn", () => {
    expect(addDaysToDateString("2026-12-30", 3)).toBe("2027-01-02");
    expect(getShortWeekdayLabel(TODAY_DATE)).toBe("Hôm nay");
    expect(getShortWeekdayLabel("2025-01-05")).toBe("Chủ nhật");
    expect(getShortWeekdayLabel("2025-01-06")).toBe("Thứ 2");
  });

  // Kiểm tra isUpcomingSlot và isAtLeastHoursBeforeSlot: xác định ca sắp tới và còn đủ tối thiểu N giờ trước giờ đá
  it("kiểm tra khung giờ sắp tới và khoảng cách trước giờ đá tối thiểu", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 28, 12, 0, 0));

    expect(isUpcomingSlot("2026-12-28", "15:00")).toBe(true);
    expect(isUpcomingSlot("2026-12-28", "11:00")).toBe(false);
    expect(isUpcomingSlot("", "15:00")).toBe(false);
    expect(isUpcomingSlot("2026-12-28", "xx:yy")).toBe(false);

    expect(isAtLeastHoursBeforeSlot("2026-12-28", "15:00", 3)).toBe(true);
    expect(isAtLeastHoursBeforeSlot("2026-12-28", "14:59", 3)).toBe(false);
  });

  // Kiểm tra tính thời lượng ca (phút), định dạng "17:30 – 19:00 (90 phút)" và gom các mức thời lượng duy nhất
  it("tính thời lượng ca, định dạng khung giờ và gom các mức thời lượng duy nhất", () => {
    expect(getSlotDurationMinutes("17:30", "19:00")).toBe(90);
    expect(getSlotDurationMinutes("19:00", "17:30")).toBe(0);
    expect(getSlotDurationMinutes(null, "19:00")).toBe(0);
    expect(getSlotDurationMinutes("aa:bb", "19:00")).toBe(0);

    expect(formatSlotTimeRange("17:30", "19:00")).toBe(
      "17:30 – 19:00 (90 phút)"
    );
    expect(formatSlotTimeRange("19:00", "17:30")).toBe("19:00 – 17:30");

    const slots = [
      { startTime: "07:00", endTime: "08:30" },
      { startTime: "09:00", endTime: "10:00" },
      { startTime: "10:00", endTime: "11:30" },
    ];
    expect(getUniqueSlotDurations(slots)).toEqual([60, 90]);
    expect(formatScheduleDurationLabel(slots)).toBe("60 / 90 phút/ca");
    expect(formatScheduleDurationLabel([])).toBe("");
  });

  // Kiểm tra parseTimeToMinutes và formatMinutesToTime: đổi qua lại giữa "HH:mm" và số phút, chặn giá trị sai
  it("chuyển đổi qua lại giữa chuỗi HH:mm và tổng số phút hợp lệ", () => {
    expect(parseTimeToMinutes("05:30")).toBe(330);
    expect(parseTimeToMinutes("23:59")).toBe(1439);
    expect(parseTimeToMinutes("24:00")).toBeNull();
    expect(parseTimeToMinutes("12:60")).toBeNull();
    expect(parseTimeToMinutes("5:30")).toBeNull();
    expect(parseTimeToMinutes("")).toBeNull();

    expect(formatMinutesToTime(330)).toBe("05:30");
    expect(formatMinutesToTime(0)).toBe("00:00");
    expect(formatMinutesToTime(-1)).toBe("");
    expect(formatMinutesToTime(1440)).toBe("");
    expect(formatMinutesToTime(null)).toBe("");
  });

  // Kiểm tra formatDateTimeVi và formatClockTimeVi: định dạng ngày giờ đầy đủ (có/không giây) và đồng hồ theo chuẩn Việt Nam
  it("định dạng ngày giờ và đồng hồ theo chuẩn vi-VN", () => {
    expect(formatDateTimeVi("")).toBe("—");
    expect(formatDateTimeVi("invalid", { fallback: "N/A" })).toBe("N/A");

    const formatted = formatDateTimeVi("2026-12-28T10:30:45");
    expect(formatted).toContain("28/12/2026");
    expect(formatted).toContain("10:30");

    const withSeconds = formatDateTimeVi("2026-12-28T10:30:45", {
      withSeconds: true,
    });
    expect(withSeconds).toContain("10:30:45");

    expect(formatClockTimeVi(new Date(2026, 11, 28, 9, 5, 7))).toMatch(
      /09:05:07/
    );
  });
});