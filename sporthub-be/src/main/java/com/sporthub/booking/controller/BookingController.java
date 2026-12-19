package com.sporthub.booking.controller;

import com.sporthub.booking.dto.BookingResponse;
import com.sporthub.booking.dto.BookingDetailResponse;
import com.sporthub.booking.dto.ConfirmBookingRequest;
import com.sporthub.booking.dto.CreateBookingRequest;
import com.sporthub.booking.service.BookingService;
import com.sporthub.booking.service.BookingDetailService;
import com.sporthub.booking.dto.BookingSummaryResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;
    private final BookingDetailService bookingDetailService;

    public BookingController(
            BookingService bookingService,
            BookingDetailService bookingDetailService
    ) {
        this.bookingService = bookingService;
        this.bookingDetailService = bookingDetailService;
    }

    // ===== 1. TẠO ĐƠN, GIỮ CHỖ 3 PHÚT (BƯỚC 3 -> BƯỚC 4) =====
    @PostMapping
    public ResponseEntity<BookingResponse> createBooking(
            @Valid @RequestBody CreateBookingRequest request,
            @AuthenticationPrincipal Jwt jwt // Có JWT -> lấy userId; khách vãng lai -> null
    ) {
        Long userId = jwt != null ? Long.valueOf(jwt.getSubject()) : null;
        BookingResponse created = bookingService.createBooking(request, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // ===== 2. XÁC NHẬN THANH TOÁN / CHỐT ĐƠN Ở BƯỚC 4 =====
    @PostMapping("/{bookingCode}/confirm")
    public ResponseEntity<BookingResponse> confirmBooking(
            @PathVariable String bookingCode,
            @Valid @RequestBody ConfirmBookingRequest request,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = jwt != null ? Long.valueOf(jwt.getSubject()) : null;
        return ResponseEntity.ok(bookingService.confirmBooking(bookingCode, request, userId));
    }

    // ===== 3. HỦY GIỮ CHỖ Ở BƯỚC 4 =====
    @PostMapping("/{bookingCode}/cancel")
    public ResponseEntity<BookingResponse> cancelBooking(
            @PathVariable String bookingCode,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = jwt != null ? Long.valueOf(jwt.getSubject()) : null;
        return ResponseEntity.ok(bookingService.cancelBooking(bookingCode, userId));
    }

    // ===== 4. LẤY DANH SÁCH LỊCH SỬ ĐẶT SÂN CỦA TÀI KHOẢN ĐANG ĐĂNG NHẬP =====
    @GetMapping("/me")
    public ResponseEntity<List<BookingSummaryResponse>> getMyBookings(
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(bookingDetailService.getMyBookings(userId));
    }

    // ===== 4. LẤY CHI TIẾT ĐƠN ĐẶT SÂN THEO MÃ (CHO TRANG /bookings/:bookingCode) =====
    @GetMapping("/{bookingCode}")
    public ResponseEntity<BookingDetailResponse> getBookingDetail(
            @PathVariable String bookingCode,
            @AuthenticationPrincipal Jwt jwt
    ) {
        Long userId = jwt != null ? Long.valueOf(jwt.getSubject()) : null;
        return ResponseEntity.ok(bookingDetailService.getBookingDetail(bookingCode, userId));
    }
}