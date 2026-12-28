package com.sporthub.booking.service;

import com.sporthub.booking.dto.BookingDetailResponse;
import com.sporthub.booking.dto.BookingSummaryResponse;
import com.sporthub.booking.entity.Booking;
import com.sporthub.booking.repository.BookingRepository;
import com.sporthub.common.util.ScheduleTimeUtils;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.field.repository.PricingRuleRepository;
import com.sporthub.field.repository.SubFieldRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho BookingDetailService (xem chi tiết 1 đơn đặt và lịch sử đặt sân của Người chơi)
@ExtendWith(MockitoExtension.class)
class BookingDetailServiceTest {

    @Mock
    private BookingRepository bookingRepository;
    @Mock
    private SubFieldRepository subFieldRepository;
    @Mock
    private FieldRepository fieldRepository;
    @Mock
    private PricingRuleRepository pricingRuleRepository;

    private BookingDetailService service;

    // Chạy trước mỗi ca test: lắp các kho giả (mock) vào BookingDetailService thật
    @BeforeEach
    void setUp() {
        service = new BookingDetailService(
                bookingRepository, subFieldRepository, fieldRepository, pricingRuleRepository
        );
    }

    // Hàm phụ: tạo nhanh 1 sân con giả trong RAM
    private SubField buildSubField() {
        SubField sf = new SubField();
        sf.setId(10L);
        sf.setFieldId(1L);
        sf.setName("Sân 5A");
        sf.setFieldType("Sân 5");
        return sf;
    }

    // Hàm phụ: tạo nhanh 1 sân bóng giả trong RAM
    private Field buildField() {
        Field f = new Field();
        f.setId(1L);
        f.setName("Sân Chảo Lửa");
        f.setStreetAddress("30 Phan Thúc Duyện");
        f.setWard("Phường 4");
        f.setCity("TP.HCM");
        f.setPhone("0901234567");
        return f;
    }

    // Xem chi tiết đơn: tự chuyển đơn PENDING quá hạn giữ chỗ sang EXPIRED và trả đủ thông tin sân + quy tắc giờ vàng
    @Test
    void getBookingDetail_autoExpiresOverduePendingAndMapsFullDetails() {
        Booking booking = new Booking();
        booking.setBookingCode("SPH12345678");
        booking.setSubFieldId(10L);
        booking.setUserId(7L);
        booking.setBookingDate(LocalDate.of(2026, 12, 30));
        booking.setStartTime(LocalTime.of(18, 0));
        booking.setEndTime(LocalTime.of(19, 30));
        booking.setStatus("PENDING");
        booking.setExpiresAt(ScheduleTimeUtils.nowVn().toOffsetDateTime().minusSeconds(15));
        booking.setTotalAmount(400000);
        booking.setDepositAmount(120000);
        booking.setPaidAmount(0);

        PricingRule rule = new PricingRule();
        rule.setIsPeakHour(true);
        rule.setAllowPayLater(false);
        rule.setDepositPercent((short) 30);

        when(bookingRepository.findByBookingCode("SPH12345678")).thenReturn(Optional.of(booking));
        when(bookingRepository.save(booking)).thenReturn(booking);
        when(subFieldRepository.findById(10L)).thenReturn(Optional.of(buildSubField()));
        when(fieldRepository.findById(1L)).thenReturn(Optional.of(buildField()));
        when(pricingRuleRepository.findFirstByFieldIdAndFieldTypeAndStartTimeAndIsActiveTrue(
                1L, "Sân 5", LocalTime.of(18, 0)
        )).thenReturn(Optional.of(rule));

        BookingDetailResponse res = service.getBookingDetail("SPH12345678", 7L);

        assertEquals("EXPIRED", res.status());
        assertEquals("Sân Chảo Lửa", res.fieldName());
        assertEquals("0901234567", res.fieldPhone());
        assertTrue(res.isPeakHour());
        assertFalse(res.allowPayLater());
        verify(bookingRepository).save(booking);
    }

    // Xem chi tiết đơn: chặn người lạ xem ké đơn của người khác (chống IDOR -> 403) và báo lỗi 404 khi mã đơn không tồn tại
    @Test
    void getBookingDetail_blocksIdorAndNotFound() {
        Booking booking = new Booking();
        booking.setBookingCode("SPHIDOR0001");
        booking.setUserId(7L);
        when(bookingRepository.findByBookingCode("SPHIDOR0001")).thenReturn(Optional.of(booking));
        assertThrows(AccessDeniedException.class, () -> service.getBookingDetail("SPHIDOR0001", 8L));

        when(bookingRepository.findByBookingCode("SPH40400000")).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> service.getBookingDetail("SPH40400000", 7L));
    }

    // Xem lịch sử đơn của tôi: quét hết hạn các đơn giữ chỗ quá giờ và gom tải thông tin sân 1 lượt (tránh N+1 query)
    @Test
    void getMyBookings_expiresOverdueAndBatchLoadsFieldMetadata() {
        when(bookingRepository.findByUserIdOrderByCreatedAtDesc(7L)).thenReturn(List.of());
        assertTrue(service.getMyBookings(7L).isEmpty());

        Booking booking = new Booking();
        booking.setBookingCode("SPHMY000001");
        booking.setSubFieldId(10L);
        booking.setUserId(7L);
        booking.setBookingDate(LocalDate.of(2026, 12, 30));
        booking.setStartTime(LocalTime.of(18, 0));
        booking.setEndTime(LocalTime.of(19, 30));
        booking.setStatus("CONFIRMED");
        booking.setTotalAmount(350000);

        when(bookingRepository.findByUserIdOrderByCreatedAtDesc(7L)).thenReturn(List.of(booking));
        when(subFieldRepository.findAllById(any())).thenReturn(List.of(buildSubField()));
        when(fieldRepository.findAllById(any())).thenReturn(List.of(buildField()));

        List<BookingSummaryResponse> list = service.getMyBookings(7L);
        assertEquals(1, list.size());
        assertEquals("Sân Chảo Lửa", list.getFirst().fieldName());
        assertEquals("0901234567", list.getFirst().fieldPhone());
        verify(bookingRepository, org.mockito.Mockito.times(2)).expireAllOverduePending(any());
    }
}