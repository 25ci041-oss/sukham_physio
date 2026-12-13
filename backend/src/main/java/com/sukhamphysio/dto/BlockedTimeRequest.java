package com.sukhamphysio.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;

public record BlockedTimeRequest(
        @NotNull(message = "Start date is required")
        LocalDate startDate,

        LocalDate endDate,

        @NotNull(message = "From time is required")
        LocalTime fromTime,

        @NotNull(message = "To time is required")
        LocalTime toTime,

        @NotBlank(message = "Reason is required")
        @Size(max = 200, message = "Reason must be at most 200 characters")
        String reason
) {}
