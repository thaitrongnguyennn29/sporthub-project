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

        List<SubField> subFields = subFieldRepository.findByFieldIdOrderByNameAsc(fieldId);
        List<PricingRule> activeRules = pricingRuleRepository
                .findByFieldIdAndIsActiveTrueOrderByStartTimeAsc(fieldId);
        SubFieldSummary summary = summarizeSubFields(subFields, activeRules);

        // Trường hợp cơ sở mới tạo chưa có sân con -> trả bộ số 0 gọn gàng (tránh lỗi SQL IN rỗng)
        if (summary.subFieldIds().isEmpty()) {
            return new OwnerOverviewResponse(
                    fieldId, field.getStatus(), 0, 0, activeRules.size(),
                    0, 0, 0L, 0L, 0,
                    0, 0L, 0L, 0L, 0L,
                    List.of(),
                    buildDailyRevenueSeries(sevenDaysAgo, today, Map.of(), Map.of(), Map.of())
            );
        }

        // Gộp 1 lần truy vấn dải ngày phủ cả "tháng này" lẫn "7 ngày gần nhất"
        LocalDate fromDate = firstDayOfMonth.isBefore(sevenDaysAgo) ? firstDayOfMonth : sevenDaysAgo;
        List<Booking> confirmedBookings = bookingRepository
                .findConfirmedBySubFieldIdsAndDateRange(summary.subFieldIds(), fromDate, lastDayOfMonth);
        long unpaidBookingsCountAll = bookingRepository.countUnpaidConfirmedBySubFieldIds(summary.subFieldIds());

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
                            OwnerBookingService.toResponse(b, fieldId, summary.subFieldMap().get(b.getSubFieldId()), nowOffset)
                    );
                }
            }

            if (!date.isBefore(firstDayOfMonth) && !date.isAfter(lastDayOfMonth)) {
                monthBookingsCount++;
                monthCollectedRevenue += paid;
                monthPendingCollectAmount += pending;
                monthTotalBookingValue += total;
            }

            if (!date.isBefore(sevenDaysAgo) && !date.isAfter(today)) {
                dayCountMap.merge(date, 1, Integer::sum);
                dayCollectedMap.merge(date, (long) paid, Long::sum);
                dayTotalMap.merge(date, (long) total, Long::sum);
            }
        }

        List<DailyRevenuePoint> revenueLast7Days = buildDailyRevenueSeries(
                sevenDaysAgo, today, dayCountMap, dayCollectedMap, dayTotalMap
        );
        int effectiveTodayTotalSlots = Math.max(summary.todayTotalSlots(), todayBookingsCount);

        return new OwnerOverviewResponse(
                fieldId,
                field.getStatus(),
                summary.activeSubFieldsCount(),
                summary.visibleSubFieldsCount(),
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

    // ===== 2. HÀM PHỤ GOM THÔNG SỐ SÂN CON & CHUỖI DOANH THU 7 NGÀY =====
    private record SubFieldSummary(
            List<Long> subFieldIds,
            Map<Long, SubField> subFieldMap,
            int visibleSubFieldsCount,
            int activeSubFieldsCount,
            int todayTotalSlots
    ) {}

    private SubFieldSummary summarizeSubFields(List<SubField> subFields, List<PricingRule> activeRules) {
        Map<String, Integer> activeRulesByType = new HashMap<>();
        for (PricingRule rule : activeRules) {
            activeRulesByType.merge(rule.getFieldType(), 1, Integer::sum);
        }

        int visibleCount = 0;
        int activeCount = 0;
        int todayTotalSlots = 0;
        List<Long> subFieldIds = new ArrayList<>();
        Map<Long, SubField> subFieldMap = new HashMap<>();

        for (SubField sf : subFields) {
            subFieldIds.add(sf.getId());
            subFieldMap.put(sf.getId(), sf);
            if (!"DELETED".equals(sf.getStatus())) {
                visibleCount++;
            }
            if ("ACTIVE".equals(sf.getStatus())) {
                activeCount++;
                todayTotalSlots += activeRulesByType.getOrDefault(sf.getFieldType(), 0);
            }
        }
        return new SubFieldSummary(subFieldIds, subFieldMap, visibleCount, activeCount, todayTotalSlots);
    }

    private List<DailyRevenuePoint> buildDailyRevenueSeries(
            LocalDate from,
            LocalDate to,
            Map<LocalDate, Integer> countMap,
            Map<LocalDate, Long> collectedMap,
            Map<LocalDate, Long> totalMap
    ) {
        List<DailyRevenuePoint> points = new ArrayList<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            points.add(new DailyRevenuePoint(
                    d.toString(),
                    countMap.getOrDefault(d, 0),
                    collectedMap.getOrDefault(d, 0L),
                    totalMap.getOrDefault(d, 0L)
            ));
        }
        return points;
    }
}