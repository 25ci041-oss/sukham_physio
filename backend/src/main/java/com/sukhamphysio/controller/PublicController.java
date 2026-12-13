package com.sukhamphysio.controller;

import com.sukhamphysio.dto.*;
import com.sukhamphysio.exception.RateLimitExceededException;
import com.sukhamphysio.security.RateLimiterService;
import com.sukhamphysio.service.BookingService;
import com.sukhamphysio.service.ClinicSettingsService;
import com.sukhamphysio.service.SlotAvailabilityService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final ClinicSettingsService settingsService;
    private final SlotAvailabilityService slotAvailabilityService;
    private final BookingService bookingService;
    private final RateLimiterService rateLimiterService;

    public PublicController(
            ClinicSettingsService settingsService,
            SlotAvailabilityService slotAvailabilityService,
            BookingService bookingService,
            RateLimiterService rateLimiterService
    ) {
        this.settingsService = settingsService;
        this.slotAvailabilityService = slotAvailabilityService;
        this.bookingService = bookingService;
        this.rateLimiterService = rateLimiterService;
    }

    @GetMapping("/clinic-info")
    public ResponseEntity<ClinicPublicInfoDto> getClinicInfo() {
        return ResponseEntity.ok(settingsService.getPublicInfo());
    }

    @GetMapping("/slots")
    public ResponseEntity<DaySlotsResponse> getSlots(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(defaultValue = "30") int duration
    ) {
        return ResponseEntity.ok(slotAvailabilityService.getAvailableSlots(date, duration));
    }

    @PostMapping("/appointments")
    public ResponseEntity<PublicAppointmentDto> createBooking(@Valid @RequestBody PublicBookingRequest request) {
        PublicAppointmentDto created = bookingService.createPublicBooking(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/appointments/lookup")
    public ResponseEntity<PublicLookupResponse> lookupByPhone(
            @RequestParam String phone,
            HttpServletRequest httpRequest
    ) {
        if (!rateLimiterService.allowPublicLookup(httpRequest.getRemoteAddr())) {
            throw new RateLimitExceededException("Too many lookup requests. Please wait a minute and try again.");
        }
        return ResponseEntity.ok(bookingService.lookupByPhone(phone));
    }

    @PostMapping("/appointments/{id}/cancel")
    public ResponseEntity<PublicAppointmentDto> cancelBooking(
            @PathVariable Long id,
            @Valid @RequestBody PublicCancelRequest request
    ) {
        return ResponseEntity.ok(bookingService.cancelPublicBooking(id, request));
    }

    @PutMapping("/appointments/{id}/reschedule")
    public ResponseEntity<PublicAppointmentDto> rescheduleBooking(
            @PathVariable Long id,
            @Valid @RequestBody PublicRescheduleRequest request
    ) {
        return ResponseEntity.ok(bookingService.reschedulePublicBooking(id, request));
    }
}
