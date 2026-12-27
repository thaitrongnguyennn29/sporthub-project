import { useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { extractFieldId } from "../../utils/text-utils";
import {
  MAX_ADVANCE_BOOKING_DAYS,
  MAX_BOOKING_DATE,
  TODAY_DATE,
  formatSlotTimeRange,
  formatWeekdayAndDate,
  formatScheduleDurationLabel,
} from "../../utils/datetime-utils";
import { formatCurrencyVnd } from "../../utils/format-utils";
import { useFieldDetail } from "../../hooks/use-field-detail";
import FieldDetailHeader from "./components/field-detail-header";
import ScheduleDateBar from "../../components/schedule/schedule-date-bar";
import FieldScheduleTabs from "./components/field-schedule-tabs";
import Button from "../../components/ui/button";

const BOOKING_DRAFT_KEY = "sporthub_booking_draft";

// ===== TRANG CHI TIẾT CỤM SÂN (/fields/:fieldSlug) =====
export default function FieldDetailPage() {
  const { fieldSlug } = useParams();              // 1. Đọc param từ URL (VD: san-bong-chao-lua-1)
  const id = extractFieldId(fieldSlug);           // 2. Tách lấy id ở cuối (VD: "1")
  return <FieldDetailContent key={id} id={id} />; // 3. Đổi id -> React hủy state cũ, tạo mới sạch state
}

function FieldDetailContent({ id }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Đọc thẳng ngày & tab loại sân từ URL
  const dateParam = searchParams.get("date");
  const selectedDate =
    dateParam && dateParam >= TODAY_DATE && dateParam <= MAX_BOOKING_DATE
      ? dateParam
      : TODAY_DATE;
  const activeType = searchParams.get("type") || "";

  const [selectedBooking, setSelectedBooking] = useState(null); // Chỉ giữ state tạm cho ô 90 phút đang chọn

  // Dữ liệu truyền sẵn từ FieldCard (chỉ dùng khi khớp đúng id trên URL)
  const preloadedField =
    location.state?.field && String(location.state.field.id) === String(id)
      ? location.state.field
      : null;

  // ===== 1. LẤY DỮ LIỆU CỤM SÂN & LỊCH TRỐNG QUA CUSTOM HOOK =====
  const {
    field,
    isLoadingField,
    fieldError,
    scheduleGroups,
    isLoadingSchedule,
    scheduleError,
    reloadSchedule,
  } = useFieldDetail(id, selectedDate, preloadedField);

  // Nếu tab đang chọn không tồn tại trong lịch của sân này -> tự chọn tab đầu tiên
  const resolvedActiveType = scheduleGroups.some((g) => g.type === activeType)
    ? activeType
    : scheduleGroups[0]?.type || "";

  // ===== 2. XỬ LÝ TƯƠNG TÁC NGƯỜI DÙNG =====
  const handleSelectDate = (nextDate) => {
    setSelectedBooking(null); // Đổi ngày thì xóa ô đang chọn ở ngày cũ
    const nextParams = new URLSearchParams(searchParams);
    if (nextDate === TODAY_DATE) {
      nextParams.delete("date"); // Về lại hôm nay -> bỏ ?date cho URL gọn
    } else {
      nextParams.set("date", nextDate);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleChangeType = (nextType) => {
    const nextParams = new URLSearchParams(searchParams);
    const defaultType = scheduleGroups[0]?.type || "";
    if (!nextType || nextType === defaultType) {
      nextParams.delete("type"); // Về lại tab đầu tiên -> bỏ ?type cho URL gọn
    } else {
      nextParams.set("type", nextType);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleSelectSlot = (subField, slot) => {
    const cleanSubField = { id: subField.id, name: subField.name, type: subField.type };

    setSelectedBooking((current) => {
      // Bấm lại đúng ô đang chọn -> bỏ chọn
      if (current && current.subField.id === cleanSubField.id && current.slot.id === slot.id) {
        return null;
      }
      return { subField: cleanSubField, slot, price: slot.price };
    });
  };

  const handleProceed = () => {
    if (!selectedBooking || !field) return;
    const bookingDraft = { field, selectedDate, selectedBooking };
    try {
      sessionStorage.setItem(BOOKING_DRAFT_KEY, JSON.stringify(bookingDraft)); // Giữ dữ liệu khi F5 ở /booking
    } catch {
      // Bỏ qua nếu trình duyệt chặn sessionStorage; vẫn truyền qua location.state
    }
    navigate("/booking/info", { state: bookingDraft });
  };

  // ===== 3. TRẠNG THÁI ĐANG TẢI HOẶC KHÔNG TÌM THẤY CỤM SÂN =====
  if (isLoadingField) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 bg-pale-green pt-24 pb-16 px-4 text-ink">
        <Loader2 className="size-8 animate-spin text-emerald" />
        <p className="font-body text-sm font-medium text-ink-muted">
          Đang tải thông tin sân...
        </p>
      </div>
    );
  }

  if (fieldError || !field) {
    return (
      <div className="min-h-[70vh] bg-pale-green pt-28 pb-16 px-4">
        <div className="mx-auto max-w-lg rounded-2xl border border-light-green bg-white p-8 text-center shadow-[0_2px_8px_rgba(24,56,45,0.04)]">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-red-200 bg-red-50 text-red-500">
            <AlertCircle size={26} />
          </span>
          <h1 className="mt-4 font-heading text-2xl font-bold uppercase text-forest">
            Không tìm thấy sân
          </h1>
          <p className="mt-2 font-body text-sm text-ink-muted">
            {fieldError || "Sân bạn truy cập không tồn tại hoặc đã ngừng hoạt động."}
          </p>
          <Button to="/fields" className="mt-6">
            Quay lại danh sách sân
          </Button>
        </div>
      </div>
    );
  }

  // Tính số tiền cọc ước tính theo % cọc thật từ pricing_rules (làm tròn nghìn)
  const depositPercent = selectedBooking?.slot.depositPercent ?? 30;
  const depositEstimate = selectedBooking
    ? Math.round((selectedBooking.price * depositPercent) / 100 / 1000) * 1000
    : 0;

  const activeScheduleGroup =
    scheduleGroups.find((g) => g.type === resolvedActiveType) || scheduleGroups[0];
  const durationLabel = formatScheduleDurationLabel(activeScheduleGroup?.slots);
    
  return (
    <div className="bg-pale-green text-ink">
      {/* ===== 4. HEADER TỔNG QUAN CỤM SÂN ===== */}
      <FieldDetailHeader field={field} subFieldGroups={scheduleGroups} />

      {/* ===== 5. CHỌN NGÀY + LƯỚI LỊCH THEO TAB LOẠI SÂN ===== */}
      <section
        aria-label="Chọn ngày và khung giờ đặt sân"
        className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 space-y-3"
      >
        <ScheduleDateBar
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          durationLabel={durationLabel}
          maxDays={MAX_ADVANCE_BOOKING_DAYS + 1}
          contactPhone={field.phone}
        />

        <FieldScheduleTabs
          scheduleGroups={scheduleGroups}
          activeType={resolvedActiveType}
          selectedBooking={selectedBooking}
          isLoading={isLoadingSchedule}
          errorMessage={scheduleError}
          onRetry={reloadSchedule}
          onChangeType={handleChangeType}
          onSelectDate={handleSelectDate}
          onSelectSlot={handleSelectSlot}
        />
      </section>

      {/* ===== 6. THANH TÓM TẮT ĐÁY (STICKY) KHI ĐÃ CHỌN 1 Ô ===== */}
      {selectedBooking && (
        <div
          aria-label="Tóm tắt khung giờ đã chọn"
          className="sticky bottom-0 z-30 border-t border-light-green bg-page/95 backdrop-blur-md shadow-[0_-8px_24px_rgba(14,36,31,0.12)]"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-2.5">
            {/* 6.1. Mobile: 2 cột cân đối (Trái: Sân + Ngày/Giờ | Phải: Giá + Chính sách); Desktop: 2 dòng ngang gọn */}
            <div className="flex items-start justify-between gap-3 sm:block sm:min-w-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-body text-xs font-semibold text-ink-muted">
                  <strong className="text-sm sm:text-xs text-forest">
                    {selectedBooking.subField.name} ({selectedBooking.subField.type})
                  </strong>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold sm:hidden ${
                      selectedBooking.slot.isPeakHour
                        ? "bg-cream-deep text-gold-dark"
                        : "bg-pale-green text-emerald"
                    }`}
                  >
                    {selectedBooking.slot.isPeakHour ? "Giờ vàng" : "Giờ thường"}
                  </span>
                  <span
                    aria-hidden="true"
                    className="hidden sm:inline-block size-1.5 shrink-0 rounded-full bg-emerald/75"
                  />
                  <span className="hidden sm:inline">{formatWeekdayAndDate(selectedDate)}</span>
                  <span
                    aria-hidden="true"
                    className="hidden sm:inline-block size-1.5 shrink-0 rounded-full bg-emerald/75"
                  />
                  <strong className="hidden sm:inline text-emerald tabular-nums">
                    {formatSlotTimeRange(selectedBooking.slot.startTime, selectedBooking.slot.endTime)}
                  </strong>
                </div>

                {/* Dòng ngày & giờ gọn riêng cho Mobile */}
                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-body text-xs font-semibold text-ink-muted tabular-nums sm:hidden">
                  <span>{formatWeekdayAndDate(selectedDate)}</span>
                  <span aria-hidden="true" className="size-1 shrink-0 rounded-full bg-emerald/75" />
                  <strong className="text-emerald">
                    {selectedBooking.slot.startTime} - {selectedBooking.slot.endTime}
                  </strong>
                </div>
              </div>

              {/* Giá tiền & chính sách: Cột phải trên Mobile | Dòng dưới trên Desktop */}
              <div className="shrink-0 text-right sm:mt-0.5 sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-2.5 sm:text-left">
                <span className="block font-heading text-2xl font-bold leading-none text-forest tabular-nums sm:inline">
                  {formatCurrencyVnd(selectedBooking.price)}
                </span>

                <span className="mt-1 block font-body text-[11px] font-semibold text-muted-emerald tabular-nums sm:hidden">
                  {selectedBooking.slot.isPeakHour || !selectedBooking.slot.allowPayLater
                    ? `Cọc từ ${formatCurrencyVnd(depositEstimate)}`
                    : "Trả sau 0đ / QR"}
                </span>

                <span className="hidden sm:inline-flex items-center gap-2 font-body text-xs font-semibold text-muted-emerald">
                  <span className="whitespace-nowrap">
                    {selectedBooking.slot.isPeakHour ? "Giờ vàng" : "Giờ thường"}
                  </span>
                  <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-emerald/75" />
                  <span className="tabular-nums">
                    {selectedBooking.slot.isPeakHour || !selectedBooking.slot.allowPayLater
                      ? `cọc tối thiểu ${formatCurrencyVnd(depositEstimate)} qua QR`
                      : "hỗ trợ trả sau 0đ hoặc QR"}
                  </span>
                </span>
              </div>
            </div>

            {/* 6.2. Hành động */}
            <div className="flex items-center gap-2.5 shrink-0">
              <Button variant="secondary" size="sm" onClick={() => setSelectedBooking(null)}>
                Bỏ chọn
              </Button>

              <Button size="sm" onClick={handleProceed} className="flex-1 sm:flex-initial">
                <span>Tiếp tục</span>
                <ArrowRight className="h-4 w-4 text-champagne transition-transform group-hover:translate-x-1" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}