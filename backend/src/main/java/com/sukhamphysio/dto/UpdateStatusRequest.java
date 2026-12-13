package com.sukhamphysio.dto;

import com.sukhamphysio.model.Appointment;
import jakarta.validation.constraints.NotNull;

public record UpdateStatusRequest(
        @NotNull(message = "Status is required")
        Appointment.Status status
) {}
