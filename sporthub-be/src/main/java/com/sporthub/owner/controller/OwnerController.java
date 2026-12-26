package com.sporthub.owner.controller;

import com.sporthub.owner.dto.request.CreateOwnerBookingRequest;
import com.sporthub.owner.dto.request.CreatePricingPresetRequest;
import com.sporthub.owner.dto.request.SaveFieldRequest;
import com.sporthub.owner.dto.request.SavePricingRuleRequest;
import com.sporthub.owner.dto.request.SaveSubFieldRequest;
import com.sporthub.owner.dto.response.OwnerBookingResponse;
import com.sporthub.owner.dto.response.OwnerFieldConfigResponse;
import com.sporthub.owner.dto.response.OwnerFieldOptionResponse;
import com.sporthub.owner.dto.response.OwnerPricingRuleResponse;
import com.sporthub.owner.dto.response.OwnerScheduleResponse;
import com.sporthub.owner.dto.response.OwnerSubFieldResponse;
import com.sporthub.owner.dto.response.OwnerOverviewResponse;
import com.sporthub.owner.service.OwnerBookingService;
import com.sporthub.owner.service.OwnerFieldService;
import com.sporthub.owner.service.OwnerPricingService;
import com.sporthub.owner.service.OwnerScheduleService;
import com.sporthub.owner.service.OwnerSubFieldService;
import com.sporthub.owner.service.OwnerOverviewService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/owner")
public class OwnerController {

    private final OwnerFieldService ownerFieldService;
    private final OwnerSubFieldService ownerSubFieldService;
    private final OwnerPricingService ownerPricingService;
    private final OwnerScheduleService ownerScheduleService;
    private final OwnerBookingService ownerBookingService;
    private final OwnerOverviewService ownerOverviewService;

    public OwnerController(
            OwnerFieldService ownerFieldService,
            OwnerSubFieldService ownerSubFieldService,
            OwnerPricingService ownerPricingService,
            OwnerScheduleService ownerScheduleService,
            OwnerBookingService ownerBookingService,
            OwnerOverviewService ownerOverviewService
    ) {
        this.ownerFieldService = ownerFieldService;
        this.ownerSubFieldService = ownerSubFieldService;
        this.ownerPricingService = ownerPricingService;
        this.ownerScheduleService = ownerScheduleService;
        this.ownerBookingService = ownerBookingService;
        this.ownerOverviewService = ownerOverviewService;
    }

    // ===== 1. QUẢN LÝ CƠ SỞ & BỘ CHUYỂN CƠ SỞ (FIELD SWITCHER) =====
    @GetMapping("/fields")
    public ResponseEntity<List<OwnerFieldOptionResponse>> getFields(@AuthenticationPrincipal Jwt jwt) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(ownerFieldService.getOwnerFields(ownerId));
    }

    @GetMapping("/fields/{fieldId}")
    public ResponseEntity<OwnerFieldConfigResponse> getFieldConfig(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long fieldId
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(ownerFieldService.getFieldConfig(ownerId, fieldId));
    }

    @PostMapping("/fields")
    public ResponseEntity<OwnerFieldConfigResponse> createFirstField(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody SaveFieldRequest request
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ownerFieldService.createFirstField(ownerId, request));
    }

    @PutMapping("/fields/{fieldId}")
    public ResponseEntity<OwnerFieldConfigResponse> updateField(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long fieldId,
            @Valid @RequestBody SaveFieldRequest request
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(ownerFieldService.updateField(ownerId, fieldId, request));
    }

    @PostMapping("/fields/{fieldId}/request-approval")
    public ResponseEntity<Map<String, String>> requestFieldApproval(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long fieldId
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        ownerFieldService.requestPublicApproval(ownerId, fieldId);
        return ResponseEntity.ok(Map.of(
                "message", "Đã gửi yêu cầu duyệt hiển thị tới Quản trị viên SPORTHUB."
        ));
    }

    // ===== 1B. LẤY SỐ LIỆU TỔNG QUAN CỦA 1 CƠ SỞ =====
    @GetMapping("/fields/{fieldId}/overview")
    public ResponseEntity<OwnerOverviewResponse> getOverview(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long fieldId
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(ownerOverviewService.getOverview(ownerId, fieldId));
    }

    // ===== 2. LƯỚI LỊCH VẬN HÀNH THEO NGÀY =====
    @GetMapping("/fields/{fieldId}/schedule")
    public ResponseEntity<OwnerScheduleResponse> getSchedule(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long fieldId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(ownerScheduleService.getSchedule(ownerId, fieldId, date));
    }

    // ===== 3. ĐƠN ĐẶT SÂN CỦA 1 CƠ SỞ =====
    @GetMapping("/fields/{fieldId}/bookings")
    public ResponseEntity<List<OwnerBookingResponse>> getBookings(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long fieldId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String q
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(ownerBookingService.getBookings(ownerId, fieldId, status, date, q));
    }

    @PostMapping("/fields/{fieldId}/bookings")
    public ResponseEntity<OwnerBookingResponse> createManualBooking(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long fieldId,
            @Valid @RequestBody CreateOwnerBookingRequest request
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ownerBookingService.createManualBooking(ownerId, fieldId, request));
    }

    @PutMapping("/bookings/{id}/mark-paid")
    public ResponseEntity<OwnerBookingResponse> markBookingPaid(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(ownerBookingService.markBookingPaid(ownerId, id));
    }

    @PutMapping("/bookings/{id}/cancel")
    public ResponseEntity<OwnerBookingResponse> cancelUnpaidBooking(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long id
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(ownerBookingService.cancelUnpaidBooking(ownerId, id));
    }

    // ===== 4. SÂN CON =====
    @PostMapping("/fields/{fieldId}/sub-fields")
    public ResponseEntity<OwnerSubFieldResponse> createSubField(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long fieldId,
            @Valid @RequestBody SaveSubFieldRequest request
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ownerSubFieldService.createSubField(ownerId, fieldId, request));
    }

    @PutMapping("/sub-fields/{subFieldId}")
    public ResponseEntity<OwnerSubFieldResponse> updateSubField(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long subFieldId,
            @Valid @RequestBody SaveSubFieldRequest request
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(ownerSubFieldService.updateSubField(ownerId, subFieldId, request));
    }

    @DeleteMapping("/sub-fields/{subFieldId}")
    public ResponseEntity<Void> deleteSubField(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long subFieldId
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        ownerSubFieldService.deleteSubField(ownerId, subFieldId);
        return ResponseEntity.noContent().build();
    }

    // ===== 5. BẢNG GIÁ & BỘ MẪU 90 PHÚT =====
    @PostMapping("/fields/{fieldId}/pricing-rules")
    public ResponseEntity<OwnerPricingRuleResponse> createPricingRule(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long fieldId,
            @Valid @RequestBody SavePricingRuleRequest request
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ownerPricingService.createPricingRule(ownerId, fieldId, request));
    }

    @PutMapping("/pricing-rules/{ruleId}")
    public ResponseEntity<OwnerPricingRuleResponse> updatePricingRule(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long ruleId,
            @Valid @RequestBody SavePricingRuleRequest request
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.ok(ownerPricingService.updatePricingRule(ownerId, ruleId, request));
    }

    @DeleteMapping("/pricing-rules/{ruleId}")
    public ResponseEntity<Void> deletePricingRule(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long ruleId
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        ownerPricingService.deletePricingRule(ownerId, ruleId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/fields/{fieldId}/pricing-rules/preset")
    public ResponseEntity<List<OwnerPricingRuleResponse>> createPricingPreset(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long fieldId,
            @Valid @RequestBody CreatePricingPresetRequest request
    ) {
        Long ownerId = Long.valueOf(jwt.getSubject());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ownerPricingService.createPricingPreset(ownerId, fieldId, request));
    }
}