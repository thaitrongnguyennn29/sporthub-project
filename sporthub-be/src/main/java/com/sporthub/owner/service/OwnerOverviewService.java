package com.sporthub.owner.service;

import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import com.sporthub.owner.dto.response.OwnerBookingResponse;
import com.sporthub.owner.dto.response.OwnerOverviewResponse;
import com.sporthub.owner.dto.response.OwnerOverviewResponse.DailyRevenuePoint;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class OwnerOverviewService {

    private static final int UPCOMING_TODAY_LIMIT = 5;

    private final OwnerAccessService ownerAccessService;
    private final SubFieldRepository subFieldRepository;
    private final PricingRuleRepository pricingRuleRepository;
    private final BookingRepository bookingRepository;

    public OwnerOverviewService(
            OwnerAccessService ownerAccessService,
            SubFieldRepository subFieldRepository,
            PricingRuleRepository pricingRuleRepository,
            BookingRepository bookingRepository
    ) {
        this.ownerAccessService = ownerAccessService;
        this.subFieldRepository = subFieldRepository;
        this.pricingRuleRepository = pricingRuleRepository;
        this.bookingRepository = bookingRepository;
    }

    // ===== 1. TỔNG HỢP SỐ LIỆU VẬN HÀNH & DOANH THU CỦA 1 CƠ SỞ =====
    @Transactional(readOnly = true)
    public OwnerOverviewResponse getOverview(Long ownerId, Long fieldId) {
        ownerAccessService.verifyActiveOwner(ownerId);
        Field field = ownerAccessService.getOwnedFieldOrThrow(ownerId, fieldId);

        ZonedDateTime nowVn = ScheduleTimeUtils.nowVn();
        LocalDate today = nowVn.toLocalDate();
        LocalTime currentTime = nowVn.toLocalTime();
        OffsetDateTime nowOffset = nowVn.toOffsetDateTime();

        LocalDate firstDayOfMonth = today.withDayOfMonth(1);
        LocalDate lastDayOfMonth = today.withDayOfMonth(today.lengthOfMonth());
        LocalDate sevenDaysAgo = today.minusDays(6);

        // Lấy danh sách sân con và khung giá đang bật để tính sức khỏe cơ sở & tổng ca mở bán hôm nay
        List<SubField> subFields = subFieldRepository.findByFieldIdOrderByNameAsc(fieldId);
        List<PricingRule> activeRules = pricingRuleRepository
                .findByFieldIdAndIsActiveTrueOrderByStartTimeAsc(fieldId);

        Map<String, Integer> activeRulesByType = new HashMap<>();
        for (PricingRule rule : activeRules) {
            activeRulesByType.merge(rule.getFieldType(), 1, Integer::sum);
        }

        int visibleSubFieldsCount = 0;
        int activeSubFieldsCount = 0;
        int todayTotalSlots = 0;
        List<Long> subFieldIds = new ArrayList<>();
        Map<Long, SubField> subFieldMap = new HashMap<>();
        for (SubField sf : subFields) {
            subFieldIds.add(sf.getId());
            subFieldMap.put(sf.getId(), sf);
            if (!"DELETED".equals(sf.getStatus())) {
                visibleSubFieldsCount++;
            }
            if ("ACTIVE".equals(sf.getStatus())) {
                activeSubFieldsCount++;
                todayTotalSlots += activeRulesByType.getOrDefault(sf.getFieldType(), 0);
            }
        }

        // Trường hợp cơ sở mới tạo chưa có sân con -> trả bộ số 0 gọn gàng (tránh lỗi SQL IN rỗng)
        if (subFieldIds.isEmpty()) {
            return new OwnerOverviewResponse(
                    fieldId, field.getStatus(), 0, 0, activeRules.size(),
                    0, 0, 0L, 0L, 0,
                    0, 0L, 0L, 0L, 0L,
                    List.of(),
                    buildEmpty7Days(sevenDaysAgo, today)
            );
        }

        // Gộp 1 lần truy vấn dải ngày phủ cả "tháng này" lẫn "7 ngày gần nhất"
        LocalDate fromDate = firstDayOfMonth.isBefore(sevenDaysAgo) ? firstDayOfMonth : sevenDaysAgo;
        List<Booking> confirmedBookings = bookingRepository
                .findConfirmedBySubFieldIdsAndDateRange(subFieldIds, fromDate, lastDayOfMonth);
        long unpaidBookingsCountAll = bookingRepository.countUnpaidConfirmedBySubFieldIds(subFieldIds);

        int todayBookingsCount = 0;
        long todayCollectedRevenue = 0L;
        long todayPendingCollectAmount = 0L;
        int todayUnpaidBookingsCount = 0;

        int monthBookingsCount = 0;
        long monthCollectedRevenue = 0L;
        long monthPendingCollectAmount = 0L;
        long monthTotalBookingValue = 0L;

        List<OwnerBookingResponse> upcomingTodayBookings = new ArrayList<>();
        Map<LocalDate, Integer> dayCountMap = new HashMap<>();
        Map<LocalDate, Long> dayCollectedMap = new HashMap<>();
        Map<LocalDate, Long> dayTotalMap = new HashMap<>();

        for (Booking b : confirmedBookings) {
            LocalDate date = b.getBookingDate();
            int total = b.getTotalAmount() == null ? 0 : b.getTotalAmount();
            int paid = b.getPaidAmount() == null ? 0 : b.getPaidAmount();
            int pending = Math.max(0, total - paid);

            // 1. Thống kê hôm nay + 5 ca sắp/đang đá tiếp theo
            if (today.equals(date)) {
                todayBookingsCount++;
                todayCollectedRevenue += paid;
                todayPendingCollectAmount += pending;
                if (!"PAID".equals(b.getPaymentStatus())) {
                    todayUnpaidBookingsCount++;
                }
                if (b.getEndTime() != null
                        && b.getEndTime().isAfter(currentTime)
                        && upcomingTodayBookings.size() < UPCOMING_TODAY_LIMIT) {
                    upcomingTodayBookings.add(
                            OwnerBookingService.toResponse(b, fieldId, subFieldMap.get(b.getSubFieldId()), nowOffset)
                    );
                }
            }

            // 2. Thống kê tháng hiện tại
            if (!date.isBefore(firstDayOfMonth) && !date.isAfter(lastDayOfMonth)) {
                monthBookingsCount++;
                monthCollectedRevenue += paid;
                monthPendingCollectAmount += pending;
                monthTotalBookingValue += total;
            }

            // 3. Gom xu hướng 7 ngày gần nhất
            if (!date.isBefore(sevenDaysAgo) && !date.isAfter(today)) {
                dayCountMap.merge(date, 1, Integer::sum);
                dayCollectedMap.merge(date, (long) paid, Long::sum);
                dayTotalMap.merge(date, (long) total, Long::sum);
            }
        }

        List<DailyRevenuePoint> revenueLast7Days = new ArrayList<>();
        for (LocalDate d = sevenDaysAgo; !d.isAfter(today); d = d.plusDays(1)) {
            revenueLast7Days.add(new DailyRevenuePoint(
                    d.toString(),
                    dayCountMap.getOrDefault(d, 0),
                    dayCollectedMap.getOrDefault(d, 0L),
                    dayTotalMap.getOrDefault(d, 0L)
            ));
        }

        int effectiveTodayTotalSlots = Math.max(todayTotalSlots, todayBookingsCount);

        return new OwnerOverviewResponse(
                fieldId,
                field.getStatus(),
                activeSubFieldsCount,
                visibleSubFieldsCount,
                activeRules.size(),
                todayBookingsCount,
                effectiveTodayTotalSlots,
                todayCollectedRevenue,
                todayPendingCollectAmount,
                todayUnpaidBookingsCount,
                monthBookingsCount,
                monthCollectedRevenue,
                monthPendingCollectAmount,
                monthTotalBookingValue,
                unpaidBookingsCountAll,
                upcomingTodayBookings,
                revenueLast7Days
        );
    }

    // ===== 2. TẠO CHUỖI 7 NGÀY RỖNG KHI CƠ SỞ CHƯA CÓ SÂN CON =====
    private List<DailyRevenuePoint> buildEmpty7Days(LocalDate from, LocalDate to) {
        List<DailyRevenuePoint> points = new ArrayList<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            points.add(new DailyRevenuePoint(d.toString(), 0, 0L, 0L));
        }
        return points;
    }
}