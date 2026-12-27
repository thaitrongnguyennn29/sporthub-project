import { BarChart3, CalendarCheck2, ShieldCheck } from "lucide-react";

// ===== 1. 3 GIÁ TRỊ CỐT LÕI CỦA SPORTHUB =====
const PLATFORM_HIGHLIGHTS = [
  {
    id: "schedule",
    badge: "Người chơi",
    title: "Lịch trống theo từng sân con",
    description:
      "Xem ngay khung giờ còn trống của từng sân 5, sân 7 và sân 11 theo ngày chơi thực tế mà không cần gọi hỏi từng sân.",
    Icon: CalendarCheck2,
  },
  {
    id: "booking",
    badge: "Chống đặt trùng",
    title: "Giữ chỗ & xác nhận tức thời",
    description:
      "Tạm giữ ca 3 phút chống đặt trùng lịch; hỗ trợ trả sau tại sân ở giờ thường hoặc chuyển khoản VietQR tự động chốt đơn.",
    Icon: ShieldCheck,
  },
  {
    id: "owner",
    badge: "Chủ sân",
    title: "Vận hành gọn cho chủ sân",
    description:
      "Quản lý lưới lịch theo ngày, nhận đơn trực tuyến song song đơn tại sân, thiết lập giá giờ vàng và theo dõi doanh thu rõ ràng.",
    Icon: BarChart3,
  },
];

// ===== 2. COMPONENT SECTION 5: VỀ SPORTHUB =====
export default function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-14 lg:scroll-mt-20 border-t border-light-green/80 bg-pale-green py-16 sm:py-20 text-ink"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* 2.1. Header: căn thẳng đáy khối tiêu đề trái & mô tả phải */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="font-heading text-xs sm:text-sm font-semibold uppercase tracking-wider text-muted-emerald">
              Về SportHUB
            </span>
            <h2
              id="about-heading"
              className="mt-1.5 font-heading text-3xl sm:text-4xl lg:text-5xl font-bold uppercase leading-[1.08] tracking-tight text-forest"
            >
              Đặt sân nhanh gọn <br />
              <span className="text-emerald">Vận hành minh bạch</span>
            </h2>
          </div>

          <p className="max-w-xl lg:pb-0.5 font-body text-sm sm:text-base text-ink-muted leading-relaxed">
            SportHUB kết nối người chơi bóng đá phong trào và các chủ sân tại
            TP.HCM trên một nền tảng thống nhất — minh bạch lịch trống, giá thuê
            và quy trình xác nhận ở từng khung giờ.
          </p>
        </div>

        {/* 2.2. Lưới 3 thẻ: Header (Icon trái + Tiêu đề & Badge phải) — Đường kẻ ngăn — Mô tả */}
        <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          {PLATFORM_HIGHLIGHTS.map((item) => {
            const Icon = item.Icon;
            return (
              <article
                key={item.id}
                className="flex h-full flex-col rounded-2xl border border-light-green bg-page p-5 sm:p-6 shadow-[0_2px_10px_rgba(24,56,45,0.04)]"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-pale-green text-emerald">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-heading text-xl font-bold uppercase leading-tight tracking-wide text-forest">
                      {item.title}
                    </h3>
                    <span className="mt-1 inline-flex rounded-md border border-light-green bg-pale-green px-2 py-0.5 font-body text-xs font-semibold text-forest">
                      {item.badge}
                    </span>
                  </div>
                </div>

                <p className="mt-4 flex-1 border-t border-light-green/70 pt-4 font-body text-sm text-ink-muted leading-relaxed">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}