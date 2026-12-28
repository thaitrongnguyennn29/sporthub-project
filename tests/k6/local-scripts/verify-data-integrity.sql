-- =========================================================================
-- SPORTHUB — CÁC CÂU TRUY VẤN SQL KIỂM CHỨNG TOÀN VẸN DỮ LIỆU & THỐNG KÊ
-- Chạy trực tiếp trên pgAdmin 4 để đối chiếu với API / Dashboard
-- =========================================================================

-- 1. Đếm quy mô dữ liệu sân bóng thực tế tại TP.HCM
SELECT
    (SELECT COUNT(*) FROM fields WHERE status = 'ACTIVE') AS active_fields,
    (SELECT COUNT(*) FROM fields) AS total_fields,
    (SELECT COUNT(*) FROM sub_fields WHERE status <> 'DELETED') AS total_sub_fields,
    (SELECT COUNT(*) FROM pricing_rules WHERE is_active = TRUE) AS active_pricing_rules;

-- 2. Xác minh không có bản ghi đặt trùng khung giờ đang hoạt động
SELECT
    sub_field_id,
    booking_date,
    start_time,
    COUNT(*) AS active_count
FROM bookings
WHERE status IN ('PENDING', 'CONFIRMED')
GROUP BY sub_field_id, booking_date, start_time
HAVING COUNT(*) > 1;
-- Kỳ vọng: 0 dòng trả về.

-- 3. Đối chiếu số liệu Tổng quan Quản trị viên với SQL gốc
SELECT
    (SELECT COUNT(*) FROM users WHERE account_role = 'FIELD_OWNER' AND status = 'PENDING_APPROVAL') AS pending_owners,
    (SELECT COUNT(*) FROM fields WHERE status = 'PENDING_APPROVAL') AS pending_fields,
    (SELECT COUNT(*) FROM users WHERE account_role = 'PLAYER') AS total_players,
    (SELECT COUNT(*) FROM users WHERE account_role = 'FIELD_OWNER') AS total_owners,
    (SELECT COUNT(*) FROM bookings WHERE status = 'CONFIRMED') AS confirmed_bookings,
    (SELECT COALESCE(SUM(amount), 0) FROM payment_transactions WHERE status = 'CONFIRMED') AS total_qr_revenue,
    (SELECT COUNT(*)
     FROM payment_transactions pt
     LEFT JOIN bookings b ON b.id = pt.booking_id
     WHERE pt.status <> 'CONFIRMED'
        OR (pt.status = 'CONFIRMED' AND b.total_amount IS NOT NULL AND pt.amount > b.total_amount)
    ) AS abnormal_transactions;

-- 4. Đối chiếu doanh thu tháng hiện tại của 1 cơ sở Chủ sân (thay field_id = 1)
SELECT
    sf.field_id,
    COUNT(b.id) AS month_confirmed_bookings,
    COALESCE(SUM(b.paid_amount), 0) AS month_collected_revenue,
    COALESCE(SUM(GREATEST(0, b.total_amount - b.paid_amount)), 0) AS month_pending_collect,
    COALESCE(SUM(b.total_amount), 0) AS month_total_value
FROM bookings b
JOIN sub_fields sf ON sf.id = b.sub_field_id
WHERE sf.field_id = 1
  AND b.status = 'CONFIRMED'
  AND b.booking_date >= DATE_TRUNC('month', CURRENT_DATE)
  AND b.booking_date < (DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month')
GROUP BY sf.field_id;
