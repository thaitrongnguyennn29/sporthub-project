package com.sporthub.common.exception;

import java.util.NoSuchElementException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import java.util.Map;

/**
 * Bộ xử lý lỗi tập trung toàn bộ ứng dụng SPORTHUB
 * Gom tất cả ngoại lệ về một nơi duy nhất, định dạng lỗi chuẩn { "message": "..." } cho Frontend
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // ===== 1. BẮT LỖI LOGIC NGHIỆP VỤ (VÍ DỤ: TRÙNG USERNAME/PHONE, SAI MẬT KHẨU XÁC NHẬN) =====
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleBadRequest(IllegalArgumentException e) {
        return ResponseEntity
                .badRequest()
                .body(Map.of("message", e.getMessage()));
    }

    // ===== 2. BẮT LỖI XÁC THỰC & BẢO MẬT (VÍ DỤ: SAI TÀI KHOẢN HOẶC MẬT KHẨU) =====
    @ExceptionHandler(SecurityException.class)
    public ResponseEntity<Map<String, String>> handleUnauthorized(SecurityException e) {
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("message", e.getMessage()));
    }

    // ===== 2B. BẮT LỖI KHÔNG ĐỦ QUYỀN SỞ HỮU TÀI NGUYÊN (CHỐNG IDOR -> 403, KHÔNG ĐĂNG XUẤT) =====
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> handleForbidden(AccessDeniedException e) {
        return ResponseEntity
                .status(HttpStatus.FORBIDDEN)
                .body(Map.of("message", e.getMessage()));
    }

    // ===== 2C. BẮT LỖI TẠM KHÓA ĐĂNG NHẬP DO NHẬP SAI QUÁ SỐ LẦN CHO PHÉP (429) =====
    @ExceptionHandler(LoginBlockedException.class)
    public ResponseEntity<Map<String, String>> handleLoginBlocked(LoginBlockedException e) {
        return ResponseEntity
                .status(HttpStatus.TOO_MANY_REQUESTS)
                .body(Map.of("message", e.getMessage()));
    }

    // ===== 3. BẮT LỖI RÀNG BUỘC DỮ LIỆU ĐẦU VÀO (@Valid DTO BỊ TRỐNG HOẶC SAI FORMAT) =====
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException e) {
        String errorMessage = e.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(error -> error.getDefaultMessage())
                .orElse("Dữ liệu gửi lên không hợp lệ.");

        return ResponseEntity
                .badRequest()
                .body(Map.of("message", errorMessage));
    }

    // ===== 4. BẮT LỖI REQUEST BODY JSON KHÔNG ĐỌC ĐƯỢC =====
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> handleInvalidJson(HttpMessageNotReadableException e) {
        return ResponseEntity
                .badRequest()
                .body(Map.of("message", "Dữ liệu JSON gửi lên không hợp lệ."));
    }

    // ===== 4B. BẮT LỖI KHÔNG TÌM THẤY TÀI NGUYÊN (404) =====
    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, String>> handleNotFound(NoSuchElementException e) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", e.getMessage()));
    }

    // ===== 4C. BẮT LỖI GỌI ĐƯỜNG DẪN API KHÔNG TỒN TẠI (404 THAY VÌ 500) =====
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Map<String, String>> handleNoResourceFound(NoResourceFoundException e) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", "Không tìm thấy đường dẫn API yêu cầu."));
    }

    // ===== 4D. BẮT LỖI SAI KIỂU THAM SỐ URL (VÍ DỤ: /fields/abc HOẶC date SAI FORMAT) =====
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> handleTypeMismatch(MethodArgumentTypeMismatchException e) {
        return ResponseEntity
                .badRequest()
                .body(Map.of("message", "Tham số yêu cầu không đúng định dạng."));
    }

    // ===== 4E. BẮT LỖI XUNG ĐỘT TRẠNG THÁI NGHIỆP VỤ (409) =====
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> handleConflict(IllegalStateException e) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of("message", e.getMessage()));
    }

    // ===== 4F. BẮT LỖI TRÙNG RÀNG BUỘC DB (VD: TRÙNG CA ĐẶT SÂN uq_bookings_active_slot -> 409) =====
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> handleDataIntegrity(DataIntegrityViolationException e) {
        String raw = e.getMostSpecificCause().getMessage();
        String message = raw != null && raw.contains("uq_bookings_active_slot")
                ? "Khung giờ này vừa có người khác giữ chỗ hoặc đặt. Vui lòng chọn ca khác."
                : "Dữ liệu bị trùng lặp hoặc không hợp lệ.";
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of("message", message));
    }

    // ===== 4G. BẮT LỖI TỆP ẢNH TẢI LÊN VƯỢT QUÁ GIỚI HẠN 5MB =====
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, String>> handleFileTooLarge(MaxUploadSizeExceededException e) {
        return ResponseEntity
                .badRequest()
                .body(Map.of("message", "Ảnh tải lên vượt quá giới hạn tối đa 5MB."));
    }

    // ===== 4H. BẮT LỖI GỬI FORM TẢI ẢNH NHƯNG THIẾU TỆP =====
    @ExceptionHandler(MissingServletRequestPartException.class)
    public ResponseEntity<Map<String, String>> handleMissingUploadFile(MissingServletRequestPartException e) {
        return ResponseEntity
                .badRequest()
                .body(Map.of("message", "Vui lòng chọn tệp ảnh để tải lên."));
    }

    // ===== 5. BẮT LỖI HỆ THỐNG CHƯA XỬ LÝ (500) =====
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleUnexpectedError(Exception e) {
        log.error("Lỗi hệ thống không mong muốn", e);
        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("message", "Hệ thống đang gặp sự cố. Vui lòng thử lại sau."));
    }
}