import http from "k6/http";
import { check } from "k6";
import { Counter } from "k6/metrics";

// ===== KỊCH BẢN K6: KIỂM THỬ ĐẶT TRÙNG ĐỒNG THỜI & ĐỘ TRỄ API ĐỌC / GHI =====
// Chạy cục bộ: k6 run tests/k6/booking-concurrency-and-load.js
// Tuỳ chọn đổi URL: k6 run -e BASE_URL=http://localhost:8080 tests/k6/booking-concurrency-and-load.js

const BASE_URL = __ENV.BASE_URL || "http://localhost:8080";

const raceCreated201 = new Counter("race_created_201");
const raceConflict409 = new Counter("race_conflict_409");
const serverErrors5xx = new Counter("server_errors_5xx");

export const options = {
  scenarios: {
    // 1. 20 người dùng ảo đặt trùng ĐÚNG 1 (sân con, ngày, khung giờ) cùng thời điểm
    race_double_booking: {
      executor: "per-vu-iterations",
      vus: 20,
      iterations: 1,
      exec: "testConcurrentDoubleBooking",
      startTime: "0s",
    },
    // 2. API đọc: 50 lượt gọi tìm kiếm + lưới lịch (ngưỡng P95 <= 300ms)
    read_latency: {
      executor: "shared-iterations",
      vus: 5,
      iterations: 50,
      exec: "testReadLatency",
      startTime: "3s",
    },
    // 3. API ghi: 30 lượt tạo đơn + hủy ngay trên 1 ô trống riêng (ngưỡng P95 <= 400ms)
    write_latency: {
      executor: "per-vu-iterations",
      vus: 1,
      iterations: 30,
      exec: "testWriteLatency",
      startTime: "8s",
    },
  },
  thresholds: {
    checks: ["rate==1"],
    race_created_201: ["count==1"],
    race_conflict_409: ["count==19"],
    server_errors_5xx: ["count==0"],
    "http_req_duration{type:read}": ["p(95)<300"],
    "http_req_duration{type:write}": ["p(95)<400"],
  },
};

// Hàm phụ: cộng thêm số ngày (offset) so với hôm nay và trả về chuỗi YYYY-MM-DD
function addDays(offset) {
  const d = new Date(Date.now() + offset * 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Hàm chuẩn bị (chạy 1 lần đầu tiên): tự quét tìm 2 ô sân trống ở ngày +4 để test đặt trùng và đo tốc độ ghi
export function setup() {
  const bookingDate = addDays(4);
  const fieldsRes = http.get(`${BASE_URL}/api/fields`);
  const fields = fieldsRes.json();

  let raceSlot = null;
  let writeSlot = null;
  let sampleFieldId = fields[0].id;

  for (const field of fields.slice(0, 15)) {
    const schedRes = http.get(`${BASE_URL}/api/fields/${field.id}/schedule?date=${bookingDate}`);
    if (schedRes.status !== 200) continue;
    const sched = schedRes.json();

    for (const group of sched.groups || []) {
      for (const sf of group.subFields || []) {
        for (let i = 0; i < (group.slots || []).length; i++) {
          if (sf.statuses[i] !== "AVAILABLE") continue;
          const candidate = {
            fieldId: field.id,
            subFieldId: sf.id,
            pricingRuleId: group.slots[i].id,
            bookingDate,
          };
          if (!raceSlot) {
            raceSlot = candidate;
            sampleFieldId = field.id;
          } else if (!writeSlot && (sf.id !== raceSlot.subFieldId || candidate.pricingRuleId !== raceSlot.pricingRuleId)) {
            writeSlot = candidate;
            return { raceSlot, writeSlot, sampleFieldId, bookingDate };
          }
        }
      }
    }
  }

  throw new Error("Không tìm thấy đủ 2 ô sân trống để chạy K6. Hãy kiểm tra Backend và dữ liệu ngày " + bookingDate);
}

// Kịch bản 1 (Đặt trùng đồng thời): 20 người dùng ảo bấm đặt cùng 1 ô sân -> đúng 1 đơn 201, 19 đơn 409, 0 lỗi 5xx
export function testConcurrentDoubleBooking(data) {
  const payload = JSON.stringify({
    subFieldId: data.raceSlot.subFieldId,
    pricingRuleId: data.raceSlot.pricingRuleId,
    bookingDate: data.raceSlot.bookingDate,
    customerName: `K6 Racer VU ${__VU}`,
    customerPhone: `09010000${String(__VU).padStart(2, "0")}`,
    note: "K6 concurrent double-booking test",
  });

  const res = http.post(`${BASE_URL}/api/bookings`, payload, {
    headers: { "Content-Type": "application/json" },
    tags: { type: "race" },
  });

  if (res.status === 201) raceCreated201.add(1);
  if (res.status === 409) raceConflict409.add(1);
  if (res.status >= 500) serverErrors5xx.add(1);

  check(res, {
    "race response is 201 or 409": (r) => r.status === 201 || r.status === 409,
  });
}

// Kịch bản 2 (Đo tốc độ API đọc): gọi tìm kiếm sân + xem lưới lịch 50 lượt, kiểm tra HTTP 200 và P95 < 300ms
export function testReadLatency(data) {
  const listRes = http.get(`${BASE_URL}/api/fields?q=${encodeURIComponent("Thủ Đức")}`, {
    tags: { type: "read" },
  });
  if (listRes.status >= 500) serverErrors5xx.add(1);
  check(listRes, { "GET /api/fields 200": (r) => r.status === 200 });

  const schedRes = http.get(
    `${BASE_URL}/api/fields/${data.sampleFieldId}/schedule?date=${data.bookingDate}`,
    { tags: { type: "read" } }
  );
  if (schedRes.status >= 500) serverErrors5xx.add(1);
  check(schedRes, { "GET schedule 200": (r) => r.status === 200 });
}

// Kịch bản 3 (Đo tốc độ API ghi): tạo đơn giữ chỗ rồi hủy ngay lặp 30 lượt, kiểm tra HTTP 201 và P95 < 400ms
export function testWriteLatency(data) {
  const payload = JSON.stringify({
    subFieldId: data.writeSlot.subFieldId,
    pricingRuleId: data.writeSlot.pricingRuleId,
    bookingDate: data.writeSlot.bookingDate,
    customerName: `K6 Write Test ${__ITER}`,
    customerPhone: "0908123456",
    note: "K6 write latency test",
  });

  const createRes = http.post(`${BASE_URL}/api/bookings`, payload, {
    headers: { "Content-Type": "application/json" },
    tags: { type: "write" },
  });
  if (createRes.status >= 500) serverErrors5xx.add(1);
  check(createRes, { "POST /api/bookings 201": (r) => r.status === 201 });

  // Hủy ngay giữ chỗ vừa tạo để giải phóng slot cho lượt ghi tiếp theo
  if (createRes.status === 201) {
    const code = createRes.json().bookingCode;
    http.post(`${BASE_URL}/api/bookings/${code}/cancel`, null, {
      tags: { type: "cleanup" },
    });
  }
}
