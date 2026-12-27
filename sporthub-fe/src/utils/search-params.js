import { MAX_BOOKING_DATE, TODAY_DATE } from "./datetime-utils";

// ===== TIỆN ÍCH CHUYỂN ĐỔI ĐIỀU KIỆN TÌM SÂN <-> URL QUERY PARAMS =====
function appendParamValues(params, key, rawValue) {
  const values = Array.isArray(rawValue) ? rawValue : [rawValue];

  values.forEach((item) => {
    const cleaned = typeof item === "string" ? item.trim() : "";
    if (!cleaned) return;
    if (key === "date" && cleaned === TODAY_DATE) return;
    params.append(key, cleaned);
  });
}

export function buildFieldSearchParams(filters = {}) {
  const params = new URLSearchParams();

  appendParamValues(params, "q", filters.fieldName);
  appendParamValues(params, "ward", filters.wards ?? filters.ward);
  appendParamValues(params, "date", filters.playDate);
  appendParamValues(params, "time", filters.startTime);
  appendParamValues(params, "type", filters.fieldTypes);

  const pageNumber = Number.parseInt(filters.page, 10);
  if (Number.isFinite(pageNumber) && pageNumber > 1) {
    params.set("page", String(pageNumber));
  }

  if (typeof filters.sort === "string" && filters.sort.trim()) {
    params.set("sort", filters.sort.trim());
  }

  return params;
}

export function readFieldSearchParams(searchParams) {
  const wards = searchParams.getAll("ward").filter(Boolean);
  const fieldTypes = searchParams.getAll("type").filter(Boolean);
  const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const rawDate = searchParams.get("date") || "";
  const playDate =
    rawDate && rawDate >= TODAY_DATE && rawDate <= MAX_BOOKING_DATE
      ? rawDate
      : "";

  return {
    fieldName: searchParams.get("q") || "",
    wards,
    playDate,
    startTime: searchParams.get("time") || "",
    fieldTypes,
    page: Number.isFinite(parsedPage) && parsedPage > 1 ? parsedPage : 1,
    sort: searchParams.get("sort") || "",
  };
}