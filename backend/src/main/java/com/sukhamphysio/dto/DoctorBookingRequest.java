package com.sukhamphysio.dto;

import com.sukhamphysio.model.Appointment;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.LocalTime;

public record DoctorBookingRequest(
        @NotBlank(message = "Patient name is required")
        @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
        String patientName,

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit Indian mobile number")
        String phone,

        @NotNull(message = "Date is required")
        LocalDate date,

        @NotNull(message = "Start time is required")
        LocalTime startTime,

        @NotNull(message = "Duration is required")
        Integer durationMinutes,

        @NotBlank(message = "Problem area is required")
        @Size(max = 80, message = "Problem area must be at most 80 characters")
        String problemArea,

        @Size(max = 1000, message = "Description must be at most 1000 characters")
        String description,

        Appointment.Source source,

        @Size(max = 5000)
        String doctorNotes
) {}
