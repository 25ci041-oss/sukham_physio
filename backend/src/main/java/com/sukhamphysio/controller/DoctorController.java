package com.sukhamphysio.controller;

import com.sukhamphysio.config.TimeConfig;
import com.sukhamphysio.dto.*;
import com.sukhamphysio.service.BookingService;
import com.sukhamphysio.service.ClinicSettingsService;
import com.sukhamphysio.service.DoctorService;
import com.sukhamphysio.service.PasswordManagementService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/doctor")
@PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
public class DoctorController {

    private final BookingService bookingService;
    private final DoctorService doctorService;
    private final ClinicSettingsService settingsService;
    private final PasswordManagementService passwordManagementService;

    public DoctorController(
            BookingService bookingService,
            DoctorService doctorService,
            ClinicSettingsService settingsService,
            PasswordManagementService passwordManagementService
    ) {
        this.bookingService = bookingService;
        this.doctorService = doctorService;
        this.settingsService = settingsService;
        this.passwordManagementService = passwordManagementService;
    }

    @GetMapping("/appointments")
    public ResponseEntity<List<DoctorAppointmentDto>> getAppointments(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        LocalDate start = startDate != null ? startDate : LocalDate.now(TimeConfig.CLINIC_ZONE);
        LocalDate end = endDate != null ? endDate : start;
        return ResponseEntity.ok(doctorService.getAppointmentsForRange(start, end));
    }

    @PostMapping("/appointments")
    public ResponseEntity<DoctorAppointmentDto> createAppointment(@Valid @RequestBody DoctorBookingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingService.createDoctorBooking(request));
    }

    @PatchMapping("/appointments/{id}/status")
    public ResponseEntity<DoctorAppointmentDto> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStatusRequest request
    ) {
        return ResponseEntity.ok(bookingService.updateStatus(id, request.status()));
    }

    @PatchMapping("/appointments/{id}/notes")
    public ResponseEntity<DoctorAppointmentDto> updateNotes(
            @PathVariable Long id,
            @Valid @RequestBody UpdateNotesRequest request
    ) {
        return ResponseEntity.ok(bookingService.updateDoctorNotes(id, request.doctorNotes()));
    }

    @PutMapping("/appointments/{id}/reschedule")
    public ResponseEntity<DoctorAppointmentDto> reschedule(
            @PathVariable Long id,
            @Valid @RequestBody DoctorRescheduleRequest request
    ) {
        return ResponseEntity.ok(bookingService.rescheduleDoctorBooking(id, request));
    }

    @GetMapping("/appointments/export")
    public ResponseEntity<byte[]> exportCsv(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        String csv = doctorService.exportAppointmentsCsv(startDate, endDate);
        String filename = String.format("sukham-appointments-%s-to-%s.csv", startDate, endDate);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    @GetMapping("/stats")
    public ResponseEntity<DashboardStatsDto> getStats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        LocalDate target = date != null ? date : LocalDate.now(TimeConfig.CLINIC_ZONE);
        return ResponseEntity.ok(doctorService.getStatsForDate(target));
    }

    @GetMapping("/patients")
    public ResponseEntity<List<PatientSummaryDto>> searchPatients(@RequestParam(required = false) String q) {
        return ResponseEntity.ok(doctorService.searchPatients(q));
    }

    @GetMapping("/patients/{id}/history")
    public ResponseEntity<PatientHistoryDto> getPatientHistory(@PathVariable Long id) {
        return ResponseEntity.ok(doctorService.getPatientHistory(id));
    }

    @PatchMapping("/patients/{id}/rehab")
    public ResponseEntity<PatientSummaryDto> updatePatientRehab(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePatientRehabRequest request
    ) {
        return ResponseEntity.ok(doctorService.updatePatientRehab(id, request));
    }

    @GetMapping("/blocked-times")
    public ResponseEntity<List<BlockedTimeDto>> getBlockedTimes(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        LocalDate start = startDate != null ? startDate : LocalDate.now(TimeConfig.CLINIC_ZONE);
        LocalDate end = endDate != null ? endDate : start.plusDays(30);
        return ResponseEntity.ok(doctorService.getBlockedTimes(start, end));
    }

    @PostMapping("/blocked-times")
    public ResponseEntity<List<BlockedTimeDto>> createBlockedTimes(@Valid @RequestBody BlockedTimeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(doctorService.createBlockedTimes(request));
    }

    @DeleteMapping("/blocked-times/{id}")
    public ResponseEntity<Void> deleteBlockedTime(@PathVariable Long id) {
        doctorService.deleteBlockedTime(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/settings")
    public ResponseEntity<ClinicSettingsDto> getSettings() {
        return ResponseEntity.ok(settingsService.getDoctorSettings());
    }

    @PutMapping("/settings")
    public ResponseEntity<ClinicSettingsDto> updateSettings(@Valid @RequestBody ClinicSettingsDto request) {
        return ResponseEntity.ok(settingsService.updateSettings(request));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            Authentication authentication,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        passwordManagementService.changePassword(authentication.getName(), request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }
}
