package com.sporthub.common.exception;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.Map;
import java.util.NoSuchElementException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Bộ test MockMvc cho GlobalExceptionHandler (kiểm tra ánh xạ từng loại Exception sang đúng mã HTTP 400/401/403/404/409/429/500 và JSON message)
class GlobalExceptionHandlerTest {

    private GlobalExceptionHandler handler;
    private MockMvc mockMvc;

    // Chạy trước mỗi ca test: dựng máy chủ HTTP giả (MockMvc) gắn Controller giả + GlobalExceptionHandler thật
    @BeforeEach
    void setUp() {
        handler = new GlobalExceptionHandler();
        mockMvc = MockMvcBuilders.standaloneSetup(new StubExceptionController())
                .setControllerAdvice(handler)
                .build();
    }

    // Lỗi IllegalArgumentException -> trả HTTP 400 Bad Request kèm thông báo chi tiết
    @Test
    void illegalArgument_returns400WithMessage() throws Exception {
        mockMvc.perform(get("/test-ex/bad-request"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Tham số không hợp lệ."));
    }

    // Lỗi SecurityException (sai mật khẩu/token) -> trả HTTP 401 Unauthorized
    @Test
    void securityException_returns401() throws Exception {
        mockMvc.perform(get("/test-ex/unauthorized"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Sai mật khẩu."));
    }

    // Lỗi AccessDeniedException (không có quyền / chặn IDOR) -> trả HTTP 403 Forbidden
    @Test
    void accessDenied_returns403() throws Exception {
        mockMvc.perform(get("/test-ex/forbidden"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Không có quyền."));
    }

    // Lỗi LoginBlockedException (đăng nhập sai quá 5 lần) -> trả HTTP 429 Too Many Requests
    @Test
    void loginBlocked_returns429() throws Exception {
        mockMvc.perform(get("/test-ex/too-many"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value("Tạm khóa 5 phút."));
    }

    // Lỗi NoSuchElementException (không tìm thấy bản ghi) -> trả HTTP 404 Not Found
    @Test
    void notFound_returns404() throws Exception {
        mockMvc.perform(get("/test-ex/not-found"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Không tìm thấy."));
    }

    // Lỗi IllegalStateException (xung đột trạng thái nghiệp vụ) -> trả HTTP 409 Conflict
    @Test
    void illegalState_returns409() throws Exception {
        mockMvc.perform(get("/test-ex/conflict"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Xung đột trạng thái."));
    }

    // Lỗi vi phạm ràng buộc DB (DataIntegrityViolationException): tách thông báo riêng cho đặt trùng khung giờ và thông báo chung
    @Test
    void dataIntegrityViolation_returnsSpecificSlotMessageAndGenericFallback() throws Exception {
        mockMvc.perform(get("/test-ex/db-slot-dup"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Khung giờ này vừa có người khác giữ chỗ hoặc đặt. Vui lòng chọn ca khác."));

        mockMvc.perform(get("/test-ex/db-generic-dup"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Dữ liệu bị trùng lặp hoặc không hợp lệ."));
    }

    // Lỗi validate dữ liệu (@Valid), gửi JSON hỏng cú pháp hoặc sai kiểu tham số URL (/number/abc) -> đều trả HTTP 400
    @Test
    void validationAndInvalidJsonAndTypeMismatch_return400() throws Exception {
        mockMvc.perform(post("/test-ex/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Tên bắt buộc nhập."));

        mockMvc.perform(post("/test-ex/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Dữ liệu JSON gửi lên không hợp lệ."));

        mockMvc.perform(get("/test-ex/number/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Tham số yêu cầu không đúng định dạng."));
    }

    // Lỗi hệ thống ngoài dự kiến (RuntimeException) -> trả HTTP 500 kèm thông báo an toàn (không lộ stack trace)
    @Test
    void unexpectedException_returns500WithSafeMessage() throws Exception {
        mockMvc.perform(get("/test-ex/server-error"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.message").value("Hệ thống đang gặp sự cố. Vui lòng thử lại sau."));
    }

    // Lỗi không tìm thấy đường dẫn (404), file ảnh vượt dung lượng (400) và thiếu file upload (400)
    @Test
    void uploadAndNoResourceHandlers_returnExpectedStatusAndMessages() {
        ResponseEntity<Map<String, String>> notFound = handler.handleNoResourceFound(mock(NoResourceFoundException.class));
        assertEquals(404, notFound.getStatusCode().value());

        ResponseEntity<Map<String, String>> tooLarge = handler.handleFileTooLarge(new MaxUploadSizeExceededException(5_000_000L));
        assertEquals(400, tooLarge.getStatusCode().value());

        ResponseEntity<Map<String, String>> missingPart = handler.handleMissingUploadFile(new MissingServletRequestPartException("file"));
        assertEquals(400, missingPart.getStatusCode().value());
    }

    record DummyPayload(@NotBlank(message = "Tên bắt buộc nhập.") String name) {}

    // Controller giả chỉ dùng trong test này để cố tình ném từng loại Exception cho GlobalExceptionHandler bắt
    @RestController
    @RequestMapping("/test-ex")
    static class StubExceptionController {
        @GetMapping("/bad-request")
        void badRequest() { throw new IllegalArgumentException("Tham số không hợp lệ."); }

        @GetMapping("/unauthorized")
        void unauthorized() { throw new SecurityException("Sai mật khẩu."); }

        @GetMapping("/forbidden")
        void forbidden() { throw new AccessDeniedException("Không có quyền."); }

        @GetMapping("/too-many")
        void tooMany() { throw new LoginBlockedException("Tạm khóa 5 phút."); }

        @GetMapping("/not-found")
        void notFound() { throw new NoSuchElementException("Không tìm thấy."); }

        @GetMapping("/conflict")
        void conflict() { throw new IllegalStateException("Xung đột trạng thái."); }

        @GetMapping("/db-slot-dup")
        void dbSlotDup() { throw new DataIntegrityViolationException("duplicate key uq_bookings_active_slot"); }

        @GetMapping("/db-generic-dup")
        void dbGenericDup() { throw new DataIntegrityViolationException("unique_phone"); }

        @PostMapping("/validate")
        void validate(@Valid @RequestBody DummyPayload payload) {}

        @GetMapping("/number/{id}")
        void number(@PathVariable Long id) {}

        @GetMapping("/server-error")
        void serverError() { throw new RuntimeException("boom"); }
    }
}