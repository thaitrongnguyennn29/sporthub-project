# SPORTHUB — Frontend

Giao diện web cho nền tảng tìm kiếm, đặt lịch và quản lý sân bóng đá tại TP.HCM (**SPORTHUB**), phục vụ 3 vai trò: **Người chơi**, **Chủ sân** và **Quản trị viên**.

---

## 1. Công nghệ sử dụng

| Thành phần | Công nghệ / Phiên bản |
|---|---|
| Framework | React `19.3` + Vite `8.4` |
| Định tuyến | React Router `7.18` |
| Giao diện & Icon | Tailwind CSS `4.3` (`@tailwindcss/vite`) + `lucide-react` |
| Gọi API | `fetch` bản địa qua lớp tập trung `src/services/api-client.js` |
| Kiểm tra & Kiểm thử | `oxlint` `1.90` + Vitest `5.1` (`@vitest/coverage-v8`) |

---

## 2. Yêu cầu & cách chạy cục bộ

### Yêu cầu môi trường
- Node.js `>= 20` và `npm`.
- Backend Spring Boot (`sporthub-be`) chạy tại `http://localhost:8080`.

### Các bước cài đặt

1. Cài đặt thư viện:
   ```bash
   cd sporthub-fe
   npm install
   ```

2. Tạo file biến môi trường `.env` từ [.env.example](./.env.example):
   ```env
   VITE_API_BASE_URL=/api
   ```
   > Khi chạy dev tại `http://localhost:5173`, mọi request `/api/*` được Vite Dev Proxy trong [vite.config.js](./vite.config.js) chuyển tiếp tự động sang `http://localhost:8080`. Sau khi sửa `.env`, cần khởi động lại Vite dev server.

3. Khởi chạy môi trường phát triển:
   ```bash
   npm run dev
   ```

### Các lệnh thường dùng

| Lệnh | Mục đích |
|---|---|
| `npm run dev` | Chạy dev server tại `http://localhost:5173` |
| `npm run lint` | Kiểm tra lỗi và cảnh báo mã nguồn bằng `oxlint` |
| `npm run test` | Chạy 26 unit test cho `src/utils/` bằng Vitest |
| `npm run test:coverage` | Chạy unit test và xuất báo cáo độ phủ V8 (`coverage/lcov.info`) |
| `npm run build` | Đóng gói bản production vào thư mục `dist/` |
| `npm run preview` | Xem trước bản build production cục bộ |

---

## 3. Cấu trúc thư mục

```text
sporthub-fe/
├── src/
│   ├── assets/             # Hình ảnh và tài nguyên tĩnh cục bộ
│   ├── components/
│   │   ├── auth/           # Modal đăng nhập/đăng ký, cổng phân quyền (RequireAuthGate)
│   │   ├── navigation/     # Menu tài khoản (UserMenu) và chuông thông báo (NotificationBell)
│   │   ├── schedule/       # Khung lịch dùng chung (ScheduleDateBar, ScheduleGridShell)
│   │   ├── search-bar/     # Thanh tìm kiếm sân (SearchBar, LocationSearchInput, DateInput)
│   │   ├── ui/             # Bộ component dùng chung (Button, Badge, Modal, ConfirmModal,
│   │   │                   # ToggleSwitch, TimePicker, CalendarPicker, SelectOption, FormInput,
│   │   │                   # InfoRow, FieldImage, DashboardTable, DashboardFilterBar,
│   │   │                   # DashboardPageHeader, KpiCard, Toast, Pagination...)
│   │   └── field-card.jsx  # Thẻ hiển thị sân bóng & FieldCardSkeleton
│   ├── constants/          # Hằng số giao diện/nghiệp vụ dùng chung
│   ├── contexts/           # Context toàn cục (auth-context.jsx, owner-field-context.jsx)
│   ├── hooks/              # Custom hooks dùng chung (use-animated-presence, use-auth, use-owner-field,
│   │                       # use-field-search, use-field-wards, use-field-detail, use-click-outside)
│   ├── layouts/            # Khung bố cục (main-layout, dashboard-layout, navbar, footer)
│   ├── pages/
│   │   ├── home/           # Trang chủ (/home) và 6 section (gồm AboutSection, ContactSection)
│   │   ├── search-results/ # Trang tìm kiếm & lọc sân (/fields)
│   │   ├── field-detail/   # Trang chi tiết sân & lưới lịch trống (/fields/:fieldSlug)
│   │   ├── booking/        # Luồng đặt sân 5 bước (/booking/*) & chi tiết đơn (/booking/:bookingCode)
│   │   ├── my-bookings/    # Lịch sử đặt sân của Người chơi (/my-bookings)
│   │   ├── profile/        # Hồ sơ cá nhân & đổi mật khẩu (/profile)
│   │   ├── admin/          # Khu vực Quản trị viên (/admin/* — 5 trang)
│   │   └── owner/          # Khu vực Chủ sân: common/, onboarding/, overview/, schedule/, field/
│   ├── services/           # Lớp gọi API (api-client, auth-api, user-api, field-api, booking-api,
│   │                       # admin-api, owner-api, media-api, notification-api, support-api)
│   ├── utils/              # Hàm thuần tiện ích (datetime-utils, booking-status, format-utils, search-params, text-utils)
│   ├── App.jsx             # Khai báo định tuyến tổng
│   ├── index.css           # Design tokens (màu sắc, font chữ, biến giao diện)
│   └── main.jsx            # Điểm khởi chạy ứng dụng React
└── tests/
    └── utils/              # 5 file Vitest unit test phủ toàn bộ src/utils/ (26 test)
```

---

## 4. Hệ thống định tuyến chính

| Nhóm | Đường dẫn | Quyền truy cập | Ghi chú |
|---|---|---|---|
| Công khai | `/home`, `/fields`, `/fields/:fieldSlug` | Tất cả | Trang chủ, tìm kiếm 2 tầng, chi tiết & lịch trống |
| Người chơi | `/booking/*`, `/booking/:bookingCode`, `/my-bookings`, `/profile` | Đã đăng nhập | Đặt sân 5 bước, thanh toán VietQR, lịch sử & hồ sơ |
| Quản trị viên | `/admin`, `/admin/users`, `/admin/fields`, `/admin/transactions`, `/admin/support` | `ADMIN` | Tổng quan, duyệt tài khoản, duyệt/ẩn sân, đối soát QR chi tiết, xử lý hỗ trợ & duyệt cấp sân |
| Chủ sân | `/owner/onboarding`, `/owner`, `/owner/schedule`, `/owner/field` | `FIELD_OWNER` | Khởi tạo sân đầu tiên (`0` sân) & Dashboard quản lý (`≥ 1` sân: Tổng quan, Lịch & Đơn đặt, Quản lý sân) |

---

## 5. Quy ước mã nguồn chính

- **Đặt tên:** File/thư mục tiếng Anh chữ thường `kebab-case`; component `PascalCase`; biến/hàm `camelCase`; hằng số `UPPER_SNAKE_CASE`; hook bắt đầu bằng `use`.
- **Tổ chức module:** Không dùng barrel file `index.jsx` re-export; tách riêng `src/hooks/use-*.js` khỏi `src/contexts/*-context.jsx`.
- **Giao diện:** 100% dùng design tokens trong [src/index.css](./src/index.css) (không hardcode mã màu `#...`), ưu tiên tái sử dụng `src/components/ui/`.
- **Mạng & xác thực:** Mọi yêu cầu API đi qua [src/services/api-client.js](./src/services/api-client.js) (tự đính kèm JWT Bearer token `sporthub_token`, hỗ trợ JSON và `FormData`).
- **Kiểm tra trước commit:** Chạy `npm run lint` (`0 warnings, 0 errors`), `npm run test:coverage` (`26/26 Pass`) và `npm run build`.
