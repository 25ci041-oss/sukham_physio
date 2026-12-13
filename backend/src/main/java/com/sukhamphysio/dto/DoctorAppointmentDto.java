package com.sukhamphysio.dto;

import com.sukhamphysio.model.Appointment;
import com.sukhamphysio.model.Patient;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public record DoctorAppointmentDto(
        Long id,
        Long patientId,
        String patientName,
        String phone,
        Patient.TreatmentStatus patientTreatmentStatus,
        long patientRehabDays,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        int durationMinutes,
        String problemArea,
        String description,
        Appointment.Status status,
        Appointment.Source source,
        String doctorNotes,
        Instant createdAt,
        Instant updatedAt
) {}
