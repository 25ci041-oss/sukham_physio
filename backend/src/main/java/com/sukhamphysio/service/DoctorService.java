package com.sukhamphysio.service;

import com.sukhamphysio.dto.*;
import com.sukhamphysio.exception.BadRequestException;
import com.sukhamphysio.exception.ResourceNotFoundException;
import com.sukhamphysio.model.Appointment;
import com.sukhamphysio.model.BlockedTime;
import com.sukhamphysio.model.Patient;
import com.sukhamphysio.repository.AppointmentRepository;
import com.sukhamphysio.repository.BlockedTimeRepository;
import com.sukhamphysio.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class DoctorService {

    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final BlockedTimeRepository blockedTimeRepository;
    private final SlotAvailabilityService slotAvailabilityService;
    private final Clock clinicClock;

    public DoctorService(
            AppointmentRepository appointmentRepository,
            PatientRepository patientRepository,
            BlockedTimeRepository blockedTimeRepository,
            SlotAvailabilityService slotAvailabilityService,
            Clock clinicClock
    ) {
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.blockedTimeRepository = blockedTimeRepository;
        this.slotAvailabilityService = slotAvailabilityService;
        this.clinicClock = clinicClock;
    }

    @Transactional(readOnly = true)
    public List<DoctorAppointmentDto> getAppointmentsForRange(LocalDate startDate, LocalDate endDate) {
        if (endDate.isBefore(startDate)) {
            throw new BadRequestException("End date must not be before start date.");
        }
        LocalDate todayIst = LocalDate.now(clinicClock);
        return appointmentRepository.findByDateRangeWithPatient(startDate, endDate)
                .stream()
                .map(a -> BookingService.toDoctorDto(a, todayIst))
                .toList();
    }

    @Transactional(readOnly = true)
    public DashboardStatsDto getStatsForDate(LocalDate date) {
        List<Appointment> dayAppointments = appointmentRepository.findAllByDate(date);
        long booked = dayAppointments.stream().filter(a -> a.getStatus() == Appointment.Status.BOOKED).count();
        long done = dayAppointments.stream().filter(a -> a.getStatus() == Appointment.Status.DONE).count();
        long cancelled = dayAppointments.stream().filter(a -> a.getStatus() == Appointment.Status.CANCELLED).count();
        long noShow = dayAppointments.stream().filter(a -> a.getStatus() == Appointment.Status.NO_SHOW).count();

        DaySlotsResponse slots = slotAvailabilityService.getAvailableSlots(date, 30);
        long freeMorning = slots.morningSlots().stream().filter(SlotDto::available).count();
        long freeEvening = slots.eveningSlots().stream().filter(SlotDto::available).count();

        return new DashboardStatsDto(
                date,
                booked + done,
                booked,
                done,
                cancelled,
                noShow,
                freeMorning + freeEvening
        );
    }

    @Transactional(readOnly = true)
    public List<PatientSummaryDto> searchPatients(String query) {
        List<Patient> patients = (query == null || query.isBlank())
                ? patientRepository.findAllByOrderByNameAsc()
                : patientRepository.searchByNameOrPhone(query.trim());

        List<Appointment> allAppointments = appointmentRepository.findAll();
        Map<Long, Long> visitCounts = allAppointments.stream()
                .filter(a -> a.getStatus() != Appointment.Status.CANCELLED)
                .collect(Collectors.groupingBy(a -> a.getPatient().getId(), Collectors.counting()));

        Map<Long, String> latestCauses = new java.util.HashMap<>();
        allAppointments.stream()
                .sorted((a, b) -> {
                    int d = b.getDate().compareTo(a.getDate());
                    return d != 0 ? d : b.getStartTime().compareTo(a.getStartTime());
                })
                .forEach(a -> latestCauses.putIfAbsent(
                        a.getPatient().getId(),
                        a.getDescription() != null && !a.getDescription().isBlank()
                                ? a.getProblemArea() + " — " + a.getDescription()
                                : a.getProblemArea()
                ));

        LocalDate todayIst = LocalDate.now(clinicClock);
        return patients.stream()
                .map(p -> toPatientSummaryDto(
                        p,
                        visitCounts.getOrDefault(p.getId(), 0L),
                        latestCauses.getOrDefault(p.getId(), p.getRehabPlan()),
                        todayIst
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public PatientHistoryDto getPatientHistory(Long patientId) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found."));
        LocalDate todayIst = LocalDate.now(clinicClock);
        List<DoctorAppointmentDto> history = appointmentRepository.findByPatientIdWithPatient(patientId)
                .stream()
                .map(a -> BookingService.toDoctorDto(a, todayIst))
                .toList();
        long totalVisits = history.stream().filter(a -> a.status() != Appointment.Status.CANCELLED).count();
        String latestCause = history.isEmpty()
                ? patient.getRehabPlan()
                : (history.getFirst().description() != null && !history.getFirst().description().isBlank()
                    ? history.getFirst().problemArea() + " — " + history.getFirst().description()
                    : history.getFirst().problemArea());
        return new PatientHistoryDto(
                toPatientSummaryDto(patient, totalVisits, latestCause, todayIst),
                history
        );
    }

    @Transactional
    public PatientSummaryDto updatePatientRehab(Long patientId, UpdatePatientRehabRequest request) {
        Patient patient = patientRepository.findById(patientId)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found."));

        LocalDate todayIst = LocalDate.now(clinicClock);
        List<Appointment> patientAppts = appointmentRepository.findByPatientIdWithPatient(patientId);

        if (request.rehabStartDate() != null) {
            patient.setRehabStartDate(request.rehabStartDate());
        } else if (request.treatmentStatus() == Patient.TreatmentStatus.IN_REHAB && patient.getRehabStartDate() == null) {
            patient.setRehabStartDate(todayIst);
        }

        if (request.rehabPlan() != null) {
            String cleanedPlan = InputSanitizer.cleanText(request.rehabPlan(), 200);
            patient.setRehabPlan(cleanedPlan.isEmpty() ? null : cleanedPlan);
        } else if ((patient.getRehabPlan() == null || patient.getRehabPlan().isBlank()) && !patientAppts.isEmpty()) {
            patient.setRehabPlan(patientAppts.getFirst().getProblemArea());
        }

        patient.setTreatmentStatus(request.treatmentStatus());
        if (request.treatmentStatus() == Patient.TreatmentStatus.COMPLETED) {
            if (patient.getRehabCompletedDate() == null) {
                patient.setRehabCompletedDate(todayIst);
            }
        } else {
            patient.setRehabCompletedDate(null);
        }

        Patient saved = patientRepository.save(patient);
        long totalVisits = patientAppts.stream()
                .filter(a -> a.getStatus() != Appointment.Status.CANCELLED)
                .count();
        String latestCause = patientAppts.isEmpty()
                ? saved.getRehabPlan()
                : (patientAppts.getFirst().getDescription() != null && !patientAppts.getFirst().getDescription().isBlank()
                    ? patientAppts.getFirst().getProblemArea() + " — " + patientAppts.getFirst().getDescription()
                    : patientAppts.getFirst().getProblemArea());
        return toPatientSummaryDto(saved, totalVisits, latestCause, todayIst);
    }

    private PatientSummaryDto toPatientSummaryDto(Patient p, long totalVisits, String latestCause, LocalDate todayIst) {
        return new PatientSummaryDto(
                p.getId(),
                p.getName(),
                p.getPhone(),
                totalVisits,
                p.getTreatmentStatus(),
                p.getRehabStartDate(),
                p.getRehabCompletedDate(),
                p.getRehabPlan(),
                latestCause,
                BookingService.computeRehabDays(p, todayIst),
                p.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<BlockedTimeDto> getBlockedTimes(LocalDate startDate, LocalDate endDate) {
        if (endDate.isBefore(startDate)) {
            throw new BadRequestException("End date must not be before start date.");
        }
        return blockedTimeRepository.findByDateBetweenOrderByDateAscFromTimeAsc(startDate, endDate)
                .stream()
                .map(DoctorService::toBlockedDto)
                .toList();
    }

    @Transactional
    public List<BlockedTimeDto> createBlockedTimes(BlockedTimeRequest request) {
        LocalDate end = request.endDate() != null ? request.endDate() : request.startDate();
        if (end.isBefore(request.startDate())) {
            throw new BadRequestException("End date must not be before start date.");
        }
        if (ChronoUnit.DAYS.between(request.startDate(), end) > 60) {
            throw new BadRequestException("Cannot block more than 60 days at once.");
        }
        if (!request.toTime().isAfter(request.fromTime())) {
            throw new BadRequestException("End time must be after start time.");
        }
        String reason = InputSanitizer.cleanText(request.reason(), 200);
        if (reason.isEmpty()) {
            throw new BadRequestException("Reason is required.");
        }

        List<BlockedTime> created = new ArrayList<>();
        LocalDate cursor = request.startDate();
        while (!cursor.isAfter(end)) {
            BlockedTime b = new BlockedTime();
            b.setDate(cursor);
            b.setFromTime(request.fromTime());
            b.setToTime(request.toTime());
            b.setReason(reason);
            created.add(blockedTimeRepository.save(b));
            cursor = cursor.plusDays(1);
        }
        return created.stream().map(DoctorService::toBlockedDto).toList();
    }

    @Transactional
    public void deleteBlockedTime(Long id) {
        if (!blockedTimeRepository.existsById(id)) {
            throw new ResourceNotFoundException("Blocked time entry not found.");
        }
        blockedTimeRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public String exportAppointmentsCsv(LocalDate startDate, LocalDate endDate) {
        List<DoctorAppointmentDto> rows = getAppointmentsForRange(startDate, endDate);
        StringBuilder sb = new StringBuilder();
        sb.append("ID,Date,Start Time,End Time,Duration (min),Patient Name,Phone,Problem Area,Description,Status,Source,Doctor Notes\n");
        for (DoctorAppointmentDto a : rows) {
            sb.append(a.id()).append(',')
              .append(a.date()).append(',')
              .append(a.startTime()).append(',')
              .append(a.endTime()).append(',')
              .append(a.durationMinutes()).append(',')
              .append(InputSanitizer.sanitizeCsvCell(a.patientName())).append(',')
              .append(InputSanitizer.sanitizeCsvCell(a.phone())).append(',')
              .append(InputSanitizer.sanitizeCsvCell(a.problemArea())).append(',')
              .append(InputSanitizer.sanitizeCsvCell(a.description())).append(',')
              .append(a.status().name()).append(',')
              .append(a.source().name()).append(',')
              .append(InputSanitizer.sanitizeCsvCell(a.doctorNotes() == null ? "" : a.doctorNotes()))
              .append('\n');
        }
        return sb.toString();
    }

    private static BlockedTimeDto toBlockedDto(BlockedTime b) {
        return new BlockedTimeDto(b.getId(), b.getDate(), b.getFromTime(), b.getToTime(), b.getReason());
    }
}
