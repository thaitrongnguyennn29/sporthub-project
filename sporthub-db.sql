-- ============================================================================
-- SPORTHUB DATABASE SCHEMA (POSTGRESQL 18) — 8 BẢNG CHUẨN 3NF
-- Gồm 3 phần tách biệt:
--   PHẦN 1: Extension tìm kiếm tiếng Việt (unaccent, pg_trgm)
--   PHẦN 2: Khởi tạo 8 bảng dữ liệu chính
--   PHẦN 3: Khởi tạo các Index tăng tốc truy vấn & chặn đặt trùng
-- ============================================================================


-- ============================================================================
-- PHẦN 1: EXTENSION HỖ TRỢ TÌM KIẾM TIẾNG VIỆT KHÔNG DẤU & GẦN ĐÚNG
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS unaccent;   -- Bỏ dấu tiếng Việt khi tìm kiếm tầng 1
CREATE EXTENSION IF NOT EXISTS pg_trgm;    -- Tính độ tương đồng chữ khi tìm gần đúng tầng 2


-- ============================================================================
-- PHẦN 2: KHỞI TẠO 8 BẢNG DỮ LIỆU CHÍNH
-- ============================================================================

-- ===== 2.1. BẢNG USERS: Lưu tài khoản Người chơi, Chủ sân và Quản trị viên =====
CREATE TABLE users (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- Khóa chính tự tăng
    username        VARCHAR(50) NOT NULL UNIQUE,                     -- Tên đăng nhập duy nhất
    full_name       VARCHAR(150) NOT NULL,                           -- Họ và tên hiển thị
    email           VARCHAR(254) UNIQUE,                             -- Email liên hệ (có thể để trống)
    phone           VARCHAR(20) NOT NULL UNIQUE,                     -- Số điện thoại (dùng đăng nhập & liên hệ)
    password_hash   VARCHAR(255) NOT NULL,                           -- Mật khẩu đã băm bằng BCrypt
    account_role    VARCHAR(20) NOT NULL
                        CHECK (account_role IN ('PLAYER', 'FIELD_OWNER', 'ADMIN')), -- Vai trò tài khoản
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                        CHECK (status IN ('ACTIVE', 'PENDING_APPROVAL', 'LOCKED')), -- Trạng thái hoạt động/duyệt
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP   -- Thời điểm đăng ký tài khoản
);

-- ===== 2.2. BẢNG FIELDS: Lưu thông tin tổng quan từng cụm sân bóng =====
CREATE TABLE fields (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- Khóa chính cụm sân
    owner_id        BIGINT NOT NULL REFERENCES users(id),            -- Chủ sân sở hữu cụm sân này
    name            VARCHAR(150) NOT NULL,                           -- Tên cụm sân
    street_address  VARCHAR(200) NOT NULL,                           -- Số nhà và tên đường
    ward            VARCHAR(100) NOT NULL,                           -- Phường/Xã theo đơn vị hành chính mới
    city            VARCHAR(100) NOT NULL DEFAULT 'TP.HCM',          -- Tỉnh/Thành phố
    legacy_area     VARCHAR(100),                                    -- Khu vực/Quận cũ hỗ trợ tìm kiếm quen thuộc
    phone           VARCHAR(20) NOT NULL,                            -- Hotline đặt sân của cơ sở
    cover_image     VARCHAR(500),                                    -- Đường dẫn ảnh đại diện cụm sân
    google_maps_url VARCHAR(500),                                    -- Đường dẫn chỉ đường Google Maps
    rating          DECIMAL(2, 1) NOT NULL DEFAULT 5.0,              -- Điểm đánh giá trung bình (vd: 4.7)
    reviews_count   INT NOT NULL DEFAULT 0,                          -- Tổng số lượt đánh giá
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                        CHECK (status IN ('PENDING_APPROVAL', 'ACTIVE', 'HIDDEN')) -- Chờ duyệt / Đang hiển thị / Đang ẩn
);

-- ===== 2.3. BẢNG SUB_FIELDS: Lưu từng sân con thuộc một cụm sân (Sân 5A, 7B, 11A...) =====
CREATE TABLE sub_fields (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- Khóa chính sân con
    field_id        BIGINT NOT NULL REFERENCES fields(id) ON DELETE CASCADE, -- Cụm sân chứa sân con này
    name            VARCHAR(50) NOT NULL,                            -- Tên sân con (vd: 'Sân 5A', 'Sân 7B')
    field_type      VARCHAR(20) NOT NULL
                        CHECK (field_type IN ('Sân 5', 'Sân 7', 'Sân 11')), -- Loại sân thi đấu
    status          VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                        CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'DELETED')) -- Đang mở đặt / bảo trì / đã xóa mềm
);

-- ===== 2.4. BẢNG PRICING_RULES: Cấu hình khung giờ (ca 90 phút), giá thuê và chính sách cọc =====
CREATE TABLE pricing_rules (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- Khóa chính khung giá
    field_id        BIGINT NOT NULL REFERENCES fields(id) ON DELETE CASCADE, -- Cụm sân áp dụng
    field_type      VARCHAR(20) NOT NULL
                        CHECK (field_type IN ('Sân 5', 'Sân 7', 'Sân 11')), -- Loại sân áp dụng
    start_time      TIME NOT NULL,                                   -- Giờ bắt đầu ca (vd: 17:00)
    end_time        TIME NOT NULL,                                   -- Giờ kết thúc ca (vd: 18:30)
    price           INT NOT NULL CHECK (price >= 0),                 -- Giá thuê mỗi ca (VNĐ)
    is_peak_hour    BOOLEAN NOT NULL DEFAULT FALSE,                  -- TRUE nếu là khung giờ vàng
    allow_pay_later BOOLEAN NOT NULL DEFAULT TRUE,                   -- Cho phép thanh toán sau tại sân hay không
    deposit_percent SMALLINT NOT NULL DEFAULT 30
                        CHECK (deposit_percent BETWEEN 0 AND 100),   -- Tỷ lệ phần trăm cọc tối thiểu
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,                   -- Đang áp dụng hay tạm tắt
    CONSTRAINT chk_pricing_rules_time CHECK (end_time > start_time), -- Giờ kết thúc phải sau giờ bắt đầu
    CONSTRAINT chk_pricing_rules_peak_policy CHECK (
        NOT is_peak_hour OR allow_pay_later = FALSE                  -- Giờ vàng bắt buộc không cho trả sau
    ),
    CONSTRAINT uq_pricing_rules_slot UNIQUE (field_id, field_type, start_time, end_time) -- Không trùng khung giờ
);

-- ===== 2.5. BẢNG BOOKINGS: Lưu đơn đặt sân, giữ chỗ 3 phút và trạng thái thanh toán =====
CREATE TABLE bookings (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- Khóa chính nội bộ của đơn
    booking_code    VARCHAR(30) NOT NULL UNIQUE,                     -- Mã đơn công khai (vd: SPH7K4M9P2X)
    sub_field_id    BIGINT NOT NULL REFERENCES sub_fields(id),       -- Sân con được đặt
    user_id         BIGINT REFERENCES users(id),                     -- Tài khoản đặt (NULL nếu khách vãng lai)
    booking_date    DATE NOT NULL,                                   -- Ngày thi đấu
    start_time      TIME NOT NULL,                                   -- Giờ bắt đầu ca
    end_time        TIME NOT NULL,                                   -- Giờ kết thúc ca
    customer_name   VARCHAR(150) NOT NULL,                           -- Họ tên người đặt sân
    customer_phone  VARCHAR(20) NOT NULL,                            -- SĐT người đặt sân
    customer_email  VARCHAR(254),                                    -- Email nhận thông tin (không bắt buộc)
    note            VARCHAR(500),                                    -- Ghi chú thêm cho chủ sân
    total_amount    INT NOT NULL CHECK (total_amount >= 0),          -- Tổng tiền sân (VNĐ)
    deposit_amount  INT NOT NULL DEFAULT 0 CHECK (deposit_amount >= 0), -- Số tiền cọc yêu cầu (VNĐ)
    paid_amount     INT NOT NULL DEFAULT 0 CHECK (paid_amount >= 0), -- Số tiền khách đã thanh toán (VNĐ)
    payment_method  VARCHAR(20)
                        CHECK (payment_method IN ('PAY_LATER', 'QR_DEPOSIT', 'QR_FULL')), -- Hình thức thanh toán
    payment_status  VARCHAR(20) NOT NULL DEFAULT 'UNPAID'
                        CHECK (payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID')),   -- Trạng thái trả tiền
    status          VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                        CHECK (status IN ('PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED')), -- Vòng đời đơn
    expires_at      TIMESTAMPTZ,                                     -- Mốc hết hạn giữ chỗ 3 phút (khi PENDING)
    confirmed_at    TIMESTAMPTZ,                                     -- Thời điểm chốt đơn thành công
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- Thời điểm tạo đơn
    CONSTRAINT chk_bookings_time CHECK (end_time > start_time),      -- Giờ kết thúc phải sau giờ bắt đầu
    CONSTRAINT chk_bookings_amounts CHECK (
        deposit_amount <= total_amount AND paid_amount <= total_amount -- Tiền cọc/đã trả không vượt tổng tiền
    )
);

-- ===== 2.6. BẢNG PAYMENT_TRANSACTIONS: Lưu biên lai giao dịch chuyển khoản nhận từ Webhook =====
CREATE TABLE payment_transactions (
    id              BIGSERIAL PRIMARY KEY,                           -- Khóa chính giao dịch
    booking_id      BIGINT REFERENCES bookings(id),                  -- Đơn đặt sân tương ứng (NULL nếu sai mã đơn)
    booking_code    VARCHAR(30),                                     -- Mã SPH... tách được từ nội dung CK
    transaction_ref VARCHAR(100) NOT NULL UNIQUE,                    -- Mã giao dịch ngân hàng (chống xử lý trùng 2 lần)
    amount          INT NOT NULL CHECK (amount > 0),                 -- Số tiền thực nhận từ ngân hàng (VNĐ)
    content         VARCHAR(500) NOT NULL,                           -- Nội dung chuyển khoản gốc ngân hàng gửi về
    status          VARCHAR(30) NOT NULL
                        CHECK (status IN (
                            'CONFIRMED',                             -- Đủ tiền & đã chốt đơn thành công
                            'INSUFFICIENT_AMOUNT',                   -- Chuyển thiếu tiền cọc -> chưa chốt đơn
                            'BOOKING_NOT_FOUND',                     -- Nội dung CK không khớp đơn nào
                            'BOOKING_NOT_PENDING'                    -- Đơn đã hết hạn, đã hủy hoặc đã chốt trước đó
                        )),
    received_at     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP   -- Thời điểm BE nhận Webhook báo có
);

-- ===== 2.7. BẢNG NOTIFICATIONS: Lưu thông báo hệ thống cho 3 vai trò =====
CREATE TABLE notifications (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,        -- Khóa chính thông báo
    user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- Tài khoản nhận thông báo
    type            VARCHAR(40) NOT NULL,                                   -- Mã loại thông báo (VD: BOOKING_CONFIRMED)
    title           VARCHAR(160) NOT NULL,                                  -- Tiêu đề ngắn hiển thị trên chuông
    message         VARCHAR(500) NOT NULL,                                  -- Nội dung chi tiết thông báo
    target_url      VARCHAR(255),                                           -- Đường dẫn Frontend nhảy tới khi bấm (có thể NULL)
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,                         -- Trạng thái đã đọc hay chưa
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP          -- Thời điểm phát sinh thông báo
);

-- ===== 2.8. BẢNG SUPPORT_TICKETS: Lưu yêu cầu hỗ trợ, hợp tác và xin mở thêm sân =====
CREATE TABLE support_tickets (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- Khóa chính yêu cầu hỗ trợ
    user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,  -- Tài khoản gửi (NULL nếu khách vãng lai)
    category        VARCHAR(30) NOT NULL CHECK (category IN (
                        'GENERAL',                                   -- Hỗ trợ chung / đặt sân
                        'OWNER_PARTNER',                             -- Liên hệ hợp tác mở sân
                        'ADD_FIELD'                                  -- Chủ sân xin cấp thêm cơ sở thứ 2+
                    )),
    sender_name     VARCHAR(150) NOT NULL,                           -- Họ tên người gửi
    sender_phone    VARCHAR(20) NOT NULL,                            -- SĐT liên hệ lại
    sender_email    VARCHAR(254),                                    -- Email nhận phản hồi (không bắt buộc)
    subject         VARCHAR(160) NOT NULL,                           -- Tiêu đề ngắn của yêu cầu
    content         TEXT NOT NULL,                                   -- Nội dung chi tiết
    status          VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (status IN (
                        'OPEN',                                      -- Chờ Admin xử lý
                        'RESOLVED'                                   -- Đã xử lý & phản hồi
                    )),
    admin_reply     TEXT,                                            -- Nội dung phản hồi từ Admin
    created_at      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- Thời điểm gửi yêu cầu
    resolved_at     TIMESTAMPTZ,                                     -- Thời điểm Admin đánh dấu đã xử lý
    new_field       JSONB                                            -- Dữ liệu sân mới đính kèm (khi category = 'ADD_FIELD')
);


-- ============================================================================
-- PHẦN 3: CÁC INDEX TĂNG TỐC TRUY VẤN & CHẶN ĐẶT TRÙNG
-- ============================================================================

-- ===== 3.0. Index cho bảng FIELDS =====
-- Tăng tốc lọc các cụm sân đang hoạt động công khai
CREATE INDEX idx_fields_active
    ON fields (id)
    WHERE status = 'ACTIVE';

-- ===== 3.1. Index cho bảng SUB_FIELDS =====
-- Tăng tốc lấy danh sách sân con theo cụm sân và loại sân (Sân 5 / 7 / 11)
CREATE INDEX idx_sub_fields_field_type
    ON sub_fields (field_id, field_type);

-- Không trùng tên sân con trong cùng sân (bỏ qua sân con đã xóa mềm DELETED)
CREATE UNIQUE INDEX uq_sub_fields_active_name
    ON sub_fields (field_id, LOWER(name))
    WHERE status <> 'DELETED';

-- ===== 3.2. Index cho bảng PRICING_RULES =====
-- Chỉ đánh chỉ mục các khung giá đang bật (is_active = TRUE) để vẽ bảng lịch nhanh
CREATE INDEX idx_pricing_rules_field_active
    ON pricing_rules (field_id, field_type)
    WHERE is_active = TRUE;

-- ===== 3.3. Index cho bảng BOOKINGS =====
-- Ràng buộc UNIQUE từng phần: chặn tuyệt đối 2 đơn PENDING/CONFIRMED trùng cùng (sân con, ngày, giờ bắt đầu)
CREATE UNIQUE INDEX uq_bookings_active_slot
    ON bookings (sub_field_id, booking_date, start_time)
    WHERE status IN ('PENDING', 'CONFIRMED');

-- Tăng tốc lấy lịch đã đặt theo ngày & sân con khi vẽ lưới Bước 1
CREATE INDEX idx_bookings_schedule
    ON bookings (booking_date, sub_field_id);

-- Tăng tốc tra cứu Lịch sử đặt sân của tài khoản đã đăng nhập (bỏ qua đơn vãng lai user_id IS NULL)
CREATE INDEX idx_bookings_user
    ON bookings (user_id)
    WHERE user_id IS NOT NULL;

-- Tăng tốc job nền 180 giây quét các đơn PENDING đã quá hạn giữ chỗ 3 phút
CREATE INDEX idx_bookings_pending_expires
    ON bookings (expires_at)
    WHERE status = 'PENDING';

-- ===== 3.4. Index cho bảng PAYMENT_TRANSACTIONS =====
-- Tăng tốc tra cứu danh sách giao dịch thanh toán của một đơn đặt sân (phục vụ đối soát Chủ sân / Admin)
CREATE INDEX idx_payment_transactions_booking_id
    ON payment_transactions (booking_id);

-- ===== 3.5. Index cho bảng NOTIFICATIONS =====
-- Tăng tốc tải 30 thông báo mới nhất của 1 tài khoản
CREATE INDEX idx_notifications_user_created
    ON notifications (user_id, created_at DESC);

-- Partial Index tăng tốc đếm số thông báo chưa đọc (polling chuông)
CREATE INDEX idx_notifications_user_unread
    ON notifications (user_id)
    WHERE is_read = FALSE;

-- ===== 3.6. Index cho bảng SUPPORT_TICKETS =====
-- Tăng tốc Admin lọc yêu cầu theo trạng thái mới nhất
CREATE INDEX idx_support_tickets_status_created
    ON support_tickets (status, created_at DESC);

-- Tăng tốc tra cứu yêu cầu theo tài khoản người gửi
CREATE INDEX idx_support_tickets_user
    ON support_tickets (user_id, created_at DESC)
    WHERE user_id IS NOT NULL;