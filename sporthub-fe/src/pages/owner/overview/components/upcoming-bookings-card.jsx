import { ArrowRight, CalendarClock, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

const PAYMENT_BADGE = {
  PAID: { label: "Đã thu đủ", tone: "success" },
  PARTIALLY_PAID: { label: "Đã cọc", tone: "warning" },
  UNPAID: { label: "Chưa thu", tone: "danger" },
};

// ===== TẦNG 3 (PHẢI): TỐI ĐA 5 CA SẮP / ĐANG ĐÁ HÔM NAY =====
export default function UpcomingBookingsCard({ bookings = [] }) {
  return (
    <div className="flex min-h-0 flex-col rounded-2xl border border-light-green/90 bg-white shadow-xs lg:col-span-6">
      {/* Đầu thẻ đồng trục với thẻ biểu đồ bên trái */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-light-green/60 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-pale-green text-emerald">
            <CalendarClock className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-base font-bold uppercase tracking-wide text-forest leading-tight">
              Ca sắp đá hôm nay
            </h2>
            <p className="mt-0.5 font-body text-xs text-ink-muted">
              Tối đa 5 ca gần nhất chưa kết thúc trong ngày
            </p>
          </div>
        </div>

        {bookings.length > 0 && (
          <Link
            to="/owner/schedule"
            className="inline-flex shrink-0 items-center gap-1 font-body text-xs font-semibold text-emerald transition-colors hover:text-forest"
          >
            <span>Xem lịch</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      {/* Thân danh sách (cuộn nội bộ nếu màn hình ngắn, không cuộn toàn trang) */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-soft-green/70 hover:[&::-webkit-scrollbar-thumb]:bg-emerald/70">
        {bookings.length === 0 ? (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-xl bg-page/60 px-5 py-6 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-pale-green text-emerald">
              <CalendarClock className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-body text-sm font-bold text-forest">
              Chưa có ca sắp đá hôm nay
            </p>
            <p className="mt-1 max-w-xs font-body text-xs text-ink-muted leading-relaxed">
              Mở lưới lịch để theo dõi tình trạng từng sân con hoặc tạo đơn đặt trực tiếp cho khách.
            </p>
            <Button variant="secondary" size="xs" to="/owner/schedule" className="mt-3.5">
              <span>Mở Lịch & Đơn đặt</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {bookings.map((booking) => {
              const paymentMeta = PAYMENT_BADGE[booking.paymentStatus] || PAYMENT_BADGE.UNPAID;
              const remaining = Number(booking.remainingAmount || 0);

              return (
                <div
                  key={booking.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-light-green/80 bg-page/55 px-3 py-2.5 transition-colors hover:border-emerald/35 hover:bg-pale-green/45"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 font-body text-xs">
                      <span className="font-bold text-forest tabular-nums">
                        {booking.startTime} – {booking.endTime}
                      </span>
                      <span aria-hidden="true" className="size-1 rounded-full bg-emerald/40" />
                      <span className="font-semibold text-emerald">{booking.subFieldName}</span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5 font-body text-xs text-ink-muted">
                      <span className="truncate font-semibold text-ink">
                        {booking.customerName}
                      </span>
                      <span aria-hidden="true" className="size-1 rounded-full bg-emerald/40" />
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Phone className="size-3 text-emerald/80" aria-hidden="true" />
                        <span>{booking.customerPhone}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={paymentMeta.tone} dot size="xs">
                      {paymentMeta.label}
                    </Badge>
                    {remaining > 0 ? (
                      <span className="font-body text-[11px] font-semibold text-amber-700 tabular-nums">
                        Còn {formatCurrencyVnd(remaining)}
                      </span>
                    ) : (
                      <span className="font-body text-[11px] font-semibold text-forest tabular-nums">
                        {formatCurrencyVnd(booking.totalAmount)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}