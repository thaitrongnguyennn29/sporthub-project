package com.sporthub.owner.dto.response;

import java.util.List;

// Số liệu tổng quan vận hành & doanh thu của 1 cơ sở đang chọn
public record OwnerOverviewResponse(
        Long fieldId,
        String fieldStatus,
        int activeSubFieldsCount,
        int totalSubFieldsCount,
        int activePricingRulesCount,
        int todayBookingsCount,
        int todayTotalSlots,
        long todayCollectedRevenue,
        long todayPendingCollectAmount,
        int todayUnpaidBookingsCount,
        int monthBookingsCount,
        long monthCollectedRevenue,
        long monthPendingCollectAmount,
        long monthTotalBookingValue,
        long unpaidBookingsCountAll,
        List<OwnerBookingResponse> upcomingTodayBookings,
        List<DailyRevenuePoint> revenueLast7Days
) {
    public record DailyRevenuePoint(
            String date,
            int bookingsCount,
            long collectedRevenue,
            long totalValue
    ) {}
}