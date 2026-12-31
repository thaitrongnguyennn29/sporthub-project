# SPORTHUB — Nền tảng Tìm kiếm, Đặt lịch & Quản lý Sân Bóng Đá tại TP.HCM

Ứng dụng web cho phép người chơi tìm kiếm sân bóng đá (Sân 5 / Sân 7 / Sân 11) theo khu vực, loại sân và khung giờ còn trống thực tế, đặt sân trực tuyến chống đặt trùng và hỗ trợ chủ sân, quản trị viên vận hành tập trung.

- **Giao diện trực tuyến (Vercel):** https://sporthub-vn.vercel.app
- **Kiểm tra sức khỏe API (Render):** https://sporthub-be.onrender.com/api/health

---

## 1. Tính năng chính theo 3 vai trò

- **Người chơi:**
  - Tìm kiếm tiếng Việt 2 tầng (`unaccent` khớp chặt theo ranh giới số + `pg_trgm` sửa lỗi chính tả), lọc theo phường/xã, loại sân, ngày và giờ chơi (`start_time <= time < end_time`).
  - Xem chi tiết sân và lưới lịch trống theo ngày (đặt trước tối đa 7 ngày).
  - Đặt sân 5 bước kèm giữ chỗ 3 phút, khóa Redis chống đặt trùng đồng thời + ràng buộc Partial Unique Index; thanh toán trả sau tại sân (giờ thường) hoặc VietQR đối soát Webhook tự động; nhận email xác nhận bất đồng bộ và thông báo trực tiếp.
  - Theo dõi lịch sử đặt sân, hủy đơn trả sau trước giờ đá tối thiểu 3 giờ, quản lý hồ sơ và gửi yêu cầu hỗ trợ.
- **Chủ sân:**
  - Khởi tạo cơ sở đầu tiên (`/owner/onboarding`), quản lý thông tin sân, tải ảnh bìa Cloudinary (`SHA-256` + kiểm tra Magic Bytes), quản lý sân con và bảng giá (hỗ trợ tạo nhanh bộ mẫu 11 ca 90 phút, cấm trả sau ở khung giờ vàng).
  - Vận hành lưới lịch theo ngày, tạo đơn thủ công (Điện thoại/Zalo/Tại sân), xác nhận thu tiền, hủy đơn chưa thu tiền và theo dõi doanh thu 7 ngày/tháng.
  - Chuyển đổi nhiều cơ sở và gửi yêu cầu cấp thêm sân mới.
- **Quản trị viên:**
  - Theo dõi tổng quan nền tảng, phê duyệt/từ chối/khóa tài khoản, duyệt/ẩn/mở lại sân theo 3 trạng thái.
  - Đối soát chi tiết giao dịch chuyển khoản VietQR bất thường (thiếu cọc, quá hạn, sai mã đơn, tách riêng bộ lọc chuyển dư tiền `OVERPAID`).
  - Phản hồi yêu cầu hỗ trợ (gửi chuông + email bất đồng bộ) và duyệt cấp sân thứ 2+ một chạm.

---

## 2. Công nghệ & Hạ tầng

| Tầng | Công nghệ sử dụng |
|---|---|
| **Frontend** | React `19.3`, Vite `8.4`, React Router `7.18`, Tailwind CSS `4.3`, `lucide-react`, `oxlint` `1.90`, Vitest `5.1` + `@vitest/coverage-v8` |
| **Backend** | Java `25`, Spring Boot `4.1.2` (Modular Monolith), Spring Data JPA, Spring Security OAuth2 Resource Server (JWT HS256), Spring Data Redis, Spring Mail (`@Async`), JUnit 5, Mockito, MockMvc, JaCoCo `0.8.14` |
| **Cơ sở dữ liệu & Cache** | PostgreSQL `18` (8 bảng chuẩn 3NF, extension `unaccent` & `pg_trgm`), Upstash Redis Cloud (TLS) |
| **Dịch vụ ngoài** | Cloudinary (lưu trữ ảnh ký `SHA-256`), Gmail SMTP (STARTTLS), VietQR Webhook |
| **CI/CD & Triển khai** | GitHub Actions (Gitleaks, `oxlint`, Vitest, JUnit + JaCoCo, SonarCloud, Docker Build), Vercel (Frontend), Render Docker Singapore (Backend + PostgreSQL 18), UptimeRobot |

---

## 3. Cấu trúc kho mã nguồn

```text
PROJECT/
├── .github/workflows/ci.yml     # Pipeline CI 4 job (Gitleaks, FE, BE + SonarCloud, Docker Build)
├── sonar-project.properties     # Cấu hình phân tích tĩnh & ghép Coverage BE + FE lên SonarCloud
├── sporthub-be/                 # Backend Spring Boot 4.1.2 + Java 25 + Dockerfile + 22 file Unit/MockMvc Test
├── sporthub-fe/                 # Frontend React 19 + Vite 8 + 5 file Vitest Unit Test (xem sporthub-fe/README.md)
└── tests/                       # Bộ kiểm thử hệ thống chạy cục bộ
    ├── postman/                 # 35 ca API Newman + local-scripts/ (chạy Newman & đo tìm kiếm 2 tầng)
    ├── k6/                      # K6 chống đặt trùng 20 VU + đo P95 & local-scripts/ (SQL đối chiếu DB)
    └── e2e/                     # Playwright Chromium E2E (10 ca cho 3 vai trò + Mobile 390×844)
```

---

## 4. Hướng dẫn chạy cục bộ

### Yêu cầu môi trường
- **Java 25 (JDK 25)**, **Node.js ≥ 20**, **PostgreSQL 18** (bật extension `unaccent` và `pg_trgm`), **Redis** (hoặc Upstash Redis).

### Khởi chạy Backend (`sporthub-be`)
1. Tạo file `sporthub-be/src/main/resources/application.properties` (file này nằm trong `.gitignore`, không đẩy lên Git) với các thông số kết nối PostgreSQL, Redis, JWT secret, Webhook secret, Cloudinary và SMTP của máy cục bộ (tham khảo danh sách biến môi trường tại [application-prod.properties](./sporthub-be/src/main/resources/application-prod.properties)).
2. Chạy ứng dụng tại `http://localhost:8080`:
   ```bash
   cd sporthub-be
   ./mvnw spring-boot:run
   ```

### Khởi chạy Frontend (`sporthub-fe`)
1. Sao chép `sporthub-fe/.env.example` thành `sporthub-fe/.env` (`VITE_API_BASE_URL=/api`).
2. Cài thư viện và chạy dev server tại `http://localhost:5173`:
   ```bash
   cd sporthub-fe
   npm install
   npm run dev
   ```
   *(Chi tiết cấu trúc Frontend xem thêm tại [sporthub-fe/README.md](./sporthub-fe/README.md).)*

---

## 5. Kiểm thử & Chất lượng mã nguồn

### Kiểm thử đơn vị & Độ phủ (chạy tự động trên GitHub Actions CI)
```bash
# Backend: 107 Unit & MockMvc test + báo cáo JaCoCo
cd sporthub-be
./mvnw -B clean test jacoco:report

# Frontend: lint oxlint + 26 Unit test Vitest + độ phủ V8
cd sporthub-fe
npm run lint
npm run test:coverage
```

### Kiểm thử hệ thống cục bộ (`tests/`)
> **Lưu ý an toàn:** Chỉ chạy các bộ kiểm thử có thao tác ghi/tải (Newman, K6, Playwright) trên môi trường **Local** (`localhost:8080` / `localhost:5173`), không trỏ trực tiếp vào cơ sở dữ liệu Production.

- **Postman / Newman (35 ca API):** sao chép `tests/postman/local.env.example.json` → `local.env.local.json`, sau đó chạy `tests/postman/local-scripts/run-newman-api-tests.ps1`.
- **Đo độ chính xác tìm kiếm 2 tầng:** `node tests/postman/local-scripts/verify-search-accuracy.mjs`.
- **K6 chống đặt trùng 20 VU & độ trễ P95:** `k6 run tests/k6/booking-concurrency-and-load.js`.
- **Playwright E2E (10 ca):** sao chép `tests/e2e/.env.example` → `.env`, cài `npm install` trong `tests/e2e/` và chạy `npm run test:e2e`.

---

## 6. Nhóm thực hiện

- **Thái Trọng Nguyễn** — `24810118`
- **Huỳnh Thanh Tân** — `24810127`
