package com.sukhamphysio.dto;

import com.sukhamphysio.model.Appointment;
import java.time.LocalDate;
import java.time.LocalTime;

public record PublicAppointmentDto(
        Long id,
        String patientName,
        String phone,
        LocalDate date,
        LocalTime startTime,
        LocalTime endTime,
        int durationMinutes,
        String problemArea,
        String description,
        Appointment.Status status,
        Appointment.Source source
) {}
