package com.sporthub.field.repository;

import com.sporthub.booking.entity.Booking;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho FieldSpecification (kiểm chứng điều kiện lọc giờ chơi start_time <= time < end_time)
@ExtendWith(MockitoExtension.class)
class FieldSpecificationTest {

    @Mock
    private Root<Field> fieldRoot;
    @Mock
    private CriteriaQuery<Field> query;
    @Mock
    private CriteriaBuilder cb;
    @Mock
    private Subquery<Long> slotQuery;
    @Mock
    private Subquery<Long> bookingQuery;
    @Mock
    private Root<SubField> subFieldRoot;
    @Mock
    private Root<PricingRule> pricingRuleRoot;
    @Mock
    private Root<Booking> bookingRoot;
    @Mock
    private Path<LocalTime> startTimePath;
    @Mock
    private Path<LocalTime> endTimePath;

    // Lọc giờ chơi trên /fields: phải khớp đúng ca đang bao trùm giờ chọn (start_time <= time và end_time > time)
    @Test
    void buildStrictFilter_withPlayTime_appliesContainingSlotWindow() {
        ZonedDateTime nowVn = ZonedDateTime.of(
                LocalDate.of(2026, 12, 29),
                LocalTime.of(10, 0),
                ScheduleTimeUtils.VN_ZONE
        );
        LocalDate tomorrow = nowVn.toLocalDate().plusDays(1);
        LocalTime playTime = LocalTime.of(18, 0);

        when(query.subquery(Long.class)).thenReturn(slotQuery);
        when(slotQuery.from(SubField.class)).thenReturn(subFieldRoot);
        when(slotQuery.from(PricingRule.class)).thenReturn(pricingRuleRoot);
        when(slotQuery.subquery(Long.class)).thenReturn(bookingQuery);
        when(bookingQuery.from(Booking.class)).thenReturn(bookingRoot);
        when(bookingQuery.select(any())).thenReturn(bookingQuery);
        when(slotQuery.select(any())).thenReturn(slotQuery);
        lenient().doReturn(startTimePath).when(pricingRuleRoot).get("startTime");
        lenient().doReturn(endTimePath).when(pricingRuleRoot).get("endTime");

        Specification<Field> spec = FieldSpecification.buildStrictFilter(
                null, null, null, tomorrow, playTime, nowVn
        );
        spec.toPredicate(fieldRoot, query, cb);

        verify(cb).lessThanOrEqualTo(startTimePath, playTime);
        verify(cb).greaterThan(endTimePath, playTime);
    }
}