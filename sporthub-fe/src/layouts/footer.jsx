import { ArrowRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import Button from "../components/ui/button";
import footerLogo from "../assets/footer.svg";

// ===== 1. DỮ LIỆU CÁC CỘT CHÂN TRANG =====
const CURRENT_YEAR = new Date().getFullYear();

const NAV_LINKS = [
  { to: "/home", label: "Trang chủ" },
  { to: "/home#guide", label: "Hướng dẫn" },
  { to: "/home#about", label: "Về SportHUB" },
  { to: "/home#contact", label: "Liên hệ" },
];

const FEATURE_ITEMS = [
  "Tìm sân & lịch trống",
  "Đặt sân theo ca",
  "Thanh toán VietQR",
  "Quản lý lịch & doanh thu",
];

const SOCIAL_LINKS = [
  { label: "Facebook", href: "https://www.facebook.com/" },
  { label: "Instagram", href: "https://www.instagram.com/babygoat_sport/" },
  { label: "TikTok", href: "https://www.tiktok.com/" },
];

// ===== 2. COMPONENT CỘT LIÊN KẾT =====
function FooterLinkColumn({ title, items, isExternal = false, onNavClick }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="font-heading text-base font-semibold tracking-wide text-light-green">
        {title}
      </div>
      <div className="flex flex-col gap-3">
        {items.map((item) =>
          item.to ? (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => onNavClick?.(item.to)}
              className="w-fit font-body text-[15px] leading-6 text-white hover:text-champagne transition-colors duration-300"
            >
              {item.label}
            </Link>
          ) : (
            <a
              key={item.label}
              href={item.href}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              className="w-fit font-body text-[15px] leading-6 text-white hover:text-champagne transition-colors duration-300"
            >
              {item.label}
            </a>
          )
        )}
      </div>
    </div>
  );
}

// ===== 3. COMPONENT CHÂN TRANG =====
export default function Footer() {
  const location = useLocation();

  const handleNavClick = (targetPath) => {
    if (targetPath === "/home" && location.pathname === "/home" && !location.hash) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <footer className="w-full overflow-hidden bg-dark-emerald border-t border-white/10">
      {/* 3.1. Khối trên: Các cột thông tin & Lối tắt tìm sân */}
      <div className="max-w-7xl mx-auto px-6 pt-12 pb-12 sm:pt-24 sm:pb-16">
        <div className="flex flex-col xl:flex-row justify-between gap-10 sm:gap-16">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-12 md:gap-20">
            <FooterLinkColumn
              title="Điều hướng"
              items={NAV_LINKS}
              onNavClick={handleNavClick}
            />

            {/* Cột Tính năng hiển thị tĩnh, không điều hướng */}
            <div className="flex flex-col gap-6">
              <div className="font-heading text-base font-semibold tracking-wide text-light-green">
                Tính năng
              </div>
              <div className="flex flex-col gap-3">
                {FEATURE_ITEMS.map((label) => (
                  <span
                    key={label}
                    className="font-body text-[15px] leading-6 text-white/85 sm:whitespace-nowrap"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <FooterLinkColumn title="Mạng xã hội" items={SOCIAL_LINKS} isExternal />
          </div>

          <div className="w-full xl:max-w-lg flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <h3 className="font-heading text-2xl sm:text-3xl font-semibold uppercase tracking-wide text-white leading-tight sm:whitespace-nowrap">
                Sẵn sàng cho{" "}
                <span className="text-champagne">trận đấu</span> tiếp theo
              </h3>
              <p className="font-body text-sm text-light-green leading-relaxed">
                Tra cứu lịch trống thực tế theo từng sân con và giữ chỗ ngay trong
                vài thao tác tại TP.HCM.
              </p>
            </div>

            <div>
              <Button variant="gold" size="sm" to="/fields" className="gap-2">
                <span>Tìm sân ngay</span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 3.2. Đường kẻ ngang có logo ở giữa */}
      <div className="max-w-7xl mx-auto px-6">
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-x-0 top-1/2 h-px bg-linear-to-r from-transparent via-white/15 to-transparent" />
          <div className="relative px-5 bg-dark-emerald">
            <img src={footerLogo} alt="Logo SPORTHUB" className="w-12 h-12" />
          </div>
        </div>
      </div>

      {/* 3.3. Dòng bản quyền */}
      <div className="max-w-7xl mx-auto px-6 pt-8 pb-6 flex flex-col sm:flex-row justify-between items-center gap-3 font-body text-xs text-light-green">
        <p>© {CURRENT_YEAR} SPORTHUB.</p>
        <p className="text-light-green/80 text-center sm:text-right">
          Nền tảng tìm kiếm & đặt sân bóng đá mini tại TP.HCM
        </p>
      </div>

      {/* 3.4. Chữ chìm khổng lồ */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none w-full"
      >
        <div className="max-w-7xl mx-auto px-6 pt-10">
          <div className="w-full aspect-[1000/132] overflow-hidden">
            <svg viewBox="0 0 1000 220" className="block w-full h-auto">
              <text
                x="0"
                y="205"
                textLength="1000"
                lengthAdjust="spacingAndGlyphs"
                fontSize="250"
                fill="white"
                opacity="0.06"
                className="font-logo"
              >
                SPORTHUB
              </text>
            </svg>
          </div>
        </div>
      </div>
    </footer>
  );
}