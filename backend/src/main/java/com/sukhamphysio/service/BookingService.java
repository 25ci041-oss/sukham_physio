package com.sukhamphysio.service;

import com.sukhamphysio.dto.*;
import com.sukhamphysio.exception.BadRequestException;
import com.sukhamphysio.exception.ResourceNotFoundException;
import com.sukhamphysio.model.Appointment;
import com.sukhamphysio.model.BlockedTime;
import com.sukhamphysio.model.ClinicSettings;
import com.sukhamphysio.model.Patient;
import com.sukhamphysio.repository.AppointmentRepository;
import com.sukhamphysio.repository.BlockedTimeRepository;
import com.sukhamphysio.repository.ClinicSettingsRepository;
import com.sukhamphysio.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
public class BookingService {

    private final ClinicSettingsRepository clinicSettingsRepository;
    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final BlockedTimeRepository blockedTimeRepository;
    private final SlotAvailabilityService slotAvailabilityService;
    private final Clock clinicClock;

    public BookingService(
            ClinicSettingsRepository clinicSettingsRepository,
            PatientRepository patientRepository,
            AppointmentRepository appointmentRepository,
            BlockedTimeRepository blockedTimeRepository,
            SlotAvailabilityService slotAvailabilityService,
            Clock clinicClock
    ) {
        this.clinicSettingsRepository = clinicSettingsRepository;
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
        this.blockedTimeRepository = blockedTimeRepository;
        this.slotAvailabilityService = slotAvailabilityService;
        this.clinicClock = clinicClock;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public PublicAppointmentDto createPublicBooking(PublicBookingRequest request) {
        String phone = InputSanitizer.normalizeIndianPhone(request.phone());
        String name = InputSanitizer.cleanText(request.patientName(), 100);
        String problemArea = InputSanitizer.cleanText(request.problemArea(), 80);
        String description = InputSanitizer.cleanText(request.description(), 1000);

        if (name.length() < 2) {
            throw new BadRequestException("Name must be at least 2 characters.");
        }

        // Serialize concurrent bookings for this single-doctor clinic via pessimistic lock
        ClinicSettings settings = lockClinicSettings();

        LocalTime endTime = request.startTime().plusMinutes(request.durationMinutes());
        List<Appointment> overlappingAppts = appointmentRepository.findOverlappingForUpdate(
                request.date(),
                request.startTime(),
                endTime,
                SlotAvailabilityService.BLOCKING_STATUSES,
                null
        );
        List<BlockedTime> overlappingBlocks = blockedTimeRepository.findOverlapping(
                request.date(),
                request.startTime(),
                endTime
        );

        slotAvailabilityService.validateSlotForBooking(
                request.date(),
                request.startTime(),
                request.durationMinutes(),
                settings,
                overlappingAppts,
                overlappingBlocks
        );

        Patient patient = upsertPatient(phone, name, request.date(), problemArea);

        Appointment appt = new Appointment();
        appt.setPatient(patient);
        appt.setDate(request.date());
        appt.setStartTime(request.startTime());
        appt.setEndTime(endTime);
        appt.setDurationMinutes(request.durationMinutes());
        appt.setProblemArea(problemArea);
        appt.setDescription(description);
        appt.setStatus(Appointment.Status.BOOKED);
        appt.setSource(Appointment.Source.ONLINE);

        Appointment saved = appointmentRepository.save(appt);
        return toPublicDto(saved);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public DoctorAppointmentDto createDoctorBooking(DoctorBookingRequest request) {
        String phone = InputSanitizer.normalizeIndianPhone(request.phone());
        String name = InputSanitizer.cleanText(request.patientName(), 100);
        String problemArea = InputSanitizer.cleanText(request.problemArea(), 80);
        String description = InputSanitizer.cleanText(request.description(), 1000);
        String doctorNotes = request.doctorNotes() == null ? null : InputSanitizer.cleanText(request.doctorNotes(), 5000);

        if (name.length() < 2) {
            throw new BadRequestException("Patient name must be at least 2 characters.");
        }

        ClinicSettings settings = lockClinicSettings();

        LocalTime endTime = request.startTime().plusMinutes(request.durationMinutes());
        List<Appointment> overlappingAppts = appointmentRepository.findOverlappingForUpdate(
                request.date(),
                request.startTime(),
                endTime,
                SlotAvailabilityService.BLOCKING_STATUSES,
                null
        );
        List<BlockedTime> overlappingBlocks = blockedTimeRepository.findOverlapping(
                request.date(),
                request.startTime(),
                endTime
        );

        slotAvailabilityService.validateSlotForBooking(
                request.date(),
                request.startTime(),
                request.durationMinutes(),
                settings,
                overlappingAppts,
                overlappingBlocks
        );

        Patient patient = upsertPatient(phone, name, request.date(), problemArea);

        Appointment appt = new Appointment();
        appt.setPatient(patient);
        appt.setDate(request.date());
        appt.setStartTime(request.startTime());
        appt.setEndTime(endTime);
        appt.setDurationMinutes(request.durationMinutes());
        appt.setProblemArea(problemArea);
        appt.setDescription(description);
        appt.setStatus(Appointment.Status.BOOKED);
        appt.setSource(request.source() != null ? request.source() : Appointment.Source.PHONE);
        appt.setDoctorNotes(doctorNotes);

        return toDoctorDto(appointmentRepository.save(appt), LocalDate.now(clinicClock));
    }

    @Transactional(readOnly = true)
    public PublicLookupResponse lookupByPhone(String rawPhone) {
        String phone = InputSanitizer.normalizeIndianPhone(rawPhone);
        Optional<Patient> patientOpt = patientRepository.findByPhone(phone);
        if (patientOpt.isEmpty()) {
            return new PublicLookupResponse(false, null, List.of());
        }
        Patient patient = patientOpt.get();
        List<PublicAppointmentDto> appts = appointmentRepository.findByPatientPhoneWithPatient(phone)
                .stream()
                .map(BookingService::toPublicDto)
                .toList();
        return new PublicLookupResponse(true, patient.getName(), appts);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public PublicAppointmentDto cancelPublicBooking(Long appointmentId, PublicCancelRequest request) {
        String phone = InputSanitizer.normalizeIndianPhone(request.phone());
        lockClinicSettings();

        Appointment appt = appointmentRepository.findByIdWithPatient(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found."));

        if (!appt.getPatient().getPhone().equals(phone)) {
            throw new ResourceNotFoundException("Appointment not found for this phone number.");
        }
        if (appt.getStatus() != Appointment.Status.BOOKED) {
            throw new BadRequestException("Only booked appointments can be cancelled.");
        }
        if (!LocalDateTime.of(appt.getDate(), appt.getStartTime()).isAfter(LocalDateTime.now(clinicClock))) {
            throw new BadRequestException("Past appointments cannot be cancelled.");
        }

        appt.setStatus(Appointment.Status.CANCELLED);
        return toPublicDto(appointmentRepository.save(appt));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public PublicAppointmentDto reschedulePublicBooking(Long appointmentId, PublicRescheduleRequest request) {
        String phone = InputSanitizer.normalizeIndianPhone(request.phone());
        ClinicSettings settings = lockClinicSettings();

        Appointment appt = appointmentRepository.findByIdWithPatient(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found."));

        if (!appt.getPatient().getPhone().equals(phone)) {
            throw new ResourceNotFoundException("Appointment not found for this phone number.");
        }
        if (appt.getStatus() != Appointment.Status.BOOKED) {
            throw new BadRequestException("Only booked appointments can be rescheduled.");
        }

        LocalTime endTime = request.startTime().plusMinutes(request.durationMinutes());
        List<Appointment> overlappingAppts = appointmentRepository.findOverlappingForUpdate(
                request.date(),
                request.startTime(),
                endTime,
                SlotAvailabilityService.BLOCKING_STATUSES,
                appt.getId()
        );
        List<BlockedTime> overlappingBlocks = blockedTimeRepository.findOverlapping(
                request.date(),
                request.startTime(),
                endTime
        );

        slotAvailabilityService.validateSlotForBooking(
                request.date(),
                request.startTime(),
                request.durationMinutes(),
                settings,
                overlappingAppts,
                overlappingBlocks
        );

        appt.setDate(request.date());
        appt.setStartTime(request.startTime());
        appt.setEndTime(endTime);
        appt.setDurationMinutes(request.durationMinutes());
        return toPublicDto(appointmentRepository.save(appt));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public DoctorAppointmentDto rescheduleDoctorBooking(Long appointmentId, DoctorRescheduleRequest request) {
        ClinicSettings settings = lockClinicSettings();

        Appointment appt = appointmentRepository.findByIdWithPatient(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found."));

        if (appt.getStatus() == Appointment.Status.CANCELLED) {
            throw new BadRequestException("Cancelled appointments cannot be rescheduled.");
        }

        int duration = request.durationMinutes() != null ? request.durationMinutes() : appt.getDurationMinutes();
        LocalTime endTime = request.startTime().plusMinutes(duration);

        List<Appointment> overlappingAppts = appointmentRepository.findOverlappingForUpdate(
                request.date(),
                request.startTime(),
                endTime,
                SlotAvailabilityService.BLOCKING_STATUSES,
                appt.getId()
        );
        List<BlockedTime> overlappingBlocks = blockedTimeRepository.findOverlapping(
                request.date(),
                request.startTime(),
                endTime
        );

        slotAvailabilityService.validateSlotForBooking(
                request.date(),
                request.startTime(),
                duration,
                settings,
                overlappingAppts,
                overlappingBlocks
        );

        appt.setDate(request.date());
        appt.setStartTime(request.startTime());
        appt.setEndTime(endTime);
        appt.setDurationMinutes(duration);
        return toDoctorDto(appointmentRepository.save(appt), LocalDate.now(clinicClock));
    }

    @Transactional
    public DoctorAppointmentDto updateStatus(Long appointmentId, Appointment.Status newStatus) {
        Appointment appt = appointmentRepository.findByIdWithPatient(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found."));
        appt.setStatus(newStatus);
        return toDoctorDto(appointmentRepository.save(appt), LocalDate.now(clinicClock));
    }

    @Transactional
    public DoctorAppointmentDto updateDoctorNotes(Long appointmentId, String notes) {
        Appointment appt = appointmentRepository.findByIdWithPatient(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found."));
        appt.setDoctorNotes(notes == null ? null : InputSanitizer.cleanText(notes, 5000));
        return toDoctorDto(appointmentRepository.save(appt), LocalDate.now(clinicClock));
    }

    private ClinicSettings lockClinicSettings() {
        return clinicSettingsRepository.findByIdForUpdate(ClinicSettingsService.SETTINGS_ID)
                .orElseThrow(() -> new ResourceNotFoundException("Clinic settings are not initialized."));
    }

    private Patient upsertPatient(String phone, String name, LocalDate visitDate, String problemArea) {
        return patientRepository.findByPhone(phone)
                .map(existing -> {
                    existing.setName(name);
                    if (existing.getRehabPlan() == null || existing.getRehabPlan().isBlank()) {
                        existing.setRehabPlan(problemArea);
                    }
                    return patientRepository.save(existing);
                })
                .orElseGet(() -> {
                    Patient p = new Patient();
                    p.setName(name);
                    p.setPhone(phone);
                    p.setTreatmentStatus(Patient.TreatmentStatus.GENERAL);
                    p.setRehabStartDate(null);
                    p.setRehabPlan(problemArea);
                    return patientRepository.save(p);
                });
    }

    public static PublicAppointmentDto toPublicDto(Appointment a) {
        return new PublicAppointmentDto(
                a.getId(),
                a.getPatient().getName(),
                a.getPatient().getPhone(),
                a.getDate(),
                a.getStartTime(),
                a.getEndTime(),
                a.getDurationMinutes(),
                a.getProblemArea(),
                a.getDescription(),
                a.getStatus(),
                a.getSource()
        );
    }

    public static long computeRehabDays(Patient p, LocalDate todayIst) {
        if (p.getRehabStartDate() == null) {
            return 0L;
        }
        LocalDate endRef = (p.getTreatmentStatus() == Patient.TreatmentStatus.COMPLETED && p.getRehabCompletedDate() != null)
                ? p.getRehabCompletedDate()
                : todayIst;
        if (endRef.isBefore(p.getRehabStartDate())) {
            return 0L;
        }
        return ChronoUnit.DAYS.between(p.getRehabStartDate(), endRef) + 1;
    }

    public static DoctorAppointmentDto toDoctorDto(Appointment a, LocalDate todayIst) {
        Patient p = a.getPatient();
        return new DoctorAppointmentDto(
                a.getId(),
                p.getId(),
                p.getName(),
                p.getPhone(),
                p.getTreatmentStatus(),
                computeRehabDays(p, todayIst),
                a.getDate(),
                a.getStartTime(),
                a.getEndTime(),
                a.getDurationMinutes(),
                a.getProblemArea(),
                a.getDescription(),
                a.getStatus(),
                a.getSource(),
                a.getDoctorNotes(),
                a.getCreatedAt(),
                a.getUpdatedAt()
        );
    }
}
