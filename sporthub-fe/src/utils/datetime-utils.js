// ===== 1. CÁC HÀM TIỆN ÍCH TÍNH TOÁN NGÀY THÁNG VÀ LỊCH =====

function formatDateString(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getTodayDateString() {
  const today = new Date();
  return formatDateString(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate()
  );
}

export const TODAY_DATE = getTodayDateString();

// Tính thứ trong tuần (0: Chủ nhật, 1: Thứ 2, ..., 6: Thứ 7)
export function getDayOfWeek(year, month, day) {
  const monthOffsets = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  const adjustedYear = month < 3 ? year - 1 : year;
  return (
    (adjustedYear +
      Math.floor(adjustedYear / 4) -
      Math.floor(adjustedYear / 100) +
      Math.floor(adjustedYear / 400) +
      monthOffsets[month - 1] +
      day) %
    7
  );
}

function getDaysInMonth(year, month) {
  if (month === 2) {
    const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeapYear ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

// Định dạng ngắn "DD/MM/YYYY" từ chuỗi "YYYY-MM-DD"
export function formatShortDate(dateString) {
  if (!dateString) return "";
  const [year, month, day] = String(dateString).split("-");
  return `${day}/${month}/${year}`;
}

// Định dạng hiển thị "Thứ [...], DD/MM/YYYY"
export function formatWeekdayAndDate(dateString) {
  if (!dateString) return "";
  const [year, month, day] = dateString.split("-").map(Number);
  const dayOfWeek = getDayOfWeek(year, month, day);
  const weekdayLabel = dayOfWeek === 0 ? "Chủ nhật" : `Thứ ${dayOfWeek + 1}`;
  return `${weekdayLabel}, ${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
}

// Tạo danh sách các ô ngày cho bảng lịch của 1 tháng (chuẩn lưới 7 cột)
export function buildMonthCalendar(year, month) {
  const firstDayOfWeek = getDayOfWeek(year, month, 1);
  // Đổi Chủ nhật (0) thành vị trí 6, Thứ 2 (1) thành vị trí 0
  const firstColumnIndex = (firstDayOfWeek + 6) % 7;

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const daysInMonth = getDaysInMonth(year, month);
  const daysInPrevMonth = getDaysInMonth(prevYear, prevMonth);

  const calendarCells = [];

  // Các ngày cuối tháng trước
  for (let i = firstColumnIndex - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    calendarCells.push({
      day,
      dateString: formatDateString(prevYear, prevMonth, day),
      isCurrentMonth: false,
    });
  }

  // Các ngày trong tháng hiện tại
  for (let day = 1; day <= daysInMonth; day++) {
    calendarCells.push({
      day,
      dateString: formatDateString(year, month, day),
      isCurrentMonth: true,
    });
  }

  // Các ngày đầu tháng sau cho đủ hàng 7 cột
  const remainingCells = (7 - (calendarCells.length % 7)) % 7;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;

  for (let day = 1; day <= remainingCells; day++) {
    calendarCells.push({
      day,
      dateString: formatDateString(nextYear, nextMonth, day),
      isCurrentMonth: false,
    });
  }

  return calendarCells;
}

// Cộng thêm số ngày từ chuỗi "YYYY-MM-DD"
export function addDaysToDateString(baseDate, offsetDays) {
  const [year, month, day] = baseDate.split("-").map(Number);
  const date = new Date(year, month - 1, day + offsetDays);
  return formatDateString(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export const MAX_ADVANCE_BOOKING_DAYS = 7;
export const MAX_BOOKING_DATE = addDaysToDateString(
  TODAY_DATE,
  MAX_ADVANCE_BOOKING_DAYS
);
export const MIN_CANCEL_HOURS_BEFORE_START = 3;

function getSlotStartMs(bookingDate, startTime) {
  if (!bookingDate || !startTime) return null;
  const [year, month, day] = String(bookingDate).split("-").map(Number);
  const [hour, minute] = String(startTime).split(":").map(Number);
  if ([year, month, day, hour, minute].some(Number.isNaN)) return null;
  return new Date(year, month - 1, day, hour, minute).getTime();
}

// Kiểm tra khung giờ còn chưa bắt đầu & mốc trước giờ đá tối thiểu minHours giờ
export function isUpcomingSlot(bookingDate, startTime) {
  const slotStartMs = getSlotStartMs(bookingDate, startTime);
  return slotStartMs !== null && slotStartMs > Date.now();
}

export function isAtLeastHoursBeforeSlot(bookingDate, startTime, minHours) {
  const slotStartMs = getSlotStartMs(bookingDate, startTime);
  return slotStartMs !== null && slotStartMs - Date.now() >= minHours * 60 * 60 * 1000;
}

// Nhãn thứ ngắn gọn cho thanh chọn ngày nhanh ("Hôm nay", "Thứ 6", "Chủ nhật")
export function getShortWeekdayLabel(dateString) {
  if (dateString === TODAY_DATE) return "Hôm nay";
  const [year, month, day] = dateString.split("-").map(Number);
  const dayOfWeek = getDayOfWeek(year, month, day);
  return dayOfWeek === 0 ? "Chủ nhật" : `Thứ ${dayOfWeek + 1}`;
}

// ===== 2. TÍNH THỜI LƯỢNG & ĐỊNH DẠNG KHUNG GIỜ ĐỘNG (60 PHÚT / 90 PHÚT / ...) =====
export function getSlotDurationMinutes(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  const [startHour, startMinute] = String(startTime).split(":").map(Number);
  const [endHour, endMinute] = String(endTime).split(":").map(Number);
  if ([startHour, startMinute, endHour, endMinute].some(Number.isNaN)) {
    return 0;
  }
  return Math.max(0, endHour * 60 + endMinute - (startHour * 60 + startMinute));
}

export function formatSlotTimeRange(startTime, endTime) {
  const duration = getSlotDurationMinutes(startTime, endTime);
  if (duration <= 0) {
    return `${startTime} – ${endTime}`;
  }
  return `${startTime} – ${endTime} (${duration} phút)`;
}

export function getUniqueSlotDurations(slots = []) {
  const durations = new Set();
  for (const slot of slots) {
    const minutes = getSlotDurationMinutes(slot.startTime, slot.endTime);
    if (minutes > 0) durations.add(minutes);
  }
  return Array.from(durations).sort((a, b) => a - b);
}

export function formatScheduleDurationLabel(slots = []) {
  const durations = getUniqueSlotDurations(slots);
  if (durations.length === 0) return "";
  return `${durations.join(" / ")} phút/ca`;
}

export function parseTimeToMinutes(timeStr) {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [hour, minute] = timeStr.split(":").map(Number);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return hour * 60 + minute;
}

export function formatMinutesToTime(totalMinutes) {
  if (totalMinutes == null || totalMinutes < 0 || totalMinutes >= 24 * 60) return "";
  const hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

// ===== 3. ĐỊNH DẠNG NGÀY GIỜ CHUẨN VIỆT NAM (DÙNG CHUNG BẢNG & TỔNG QUAN) =====
export function formatDateTimeVi(isoString, { withSeconds = false, fallback = "—" } = {}) {
  if (!isoString) return fallback;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return fallback;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
  }).format(date);
}

export function formatClockTimeVi(date = new Date()) {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}