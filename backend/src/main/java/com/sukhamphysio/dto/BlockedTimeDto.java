package com.sukhamphysio.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record BlockedTimeDto(
        Long id,
        LocalDate date,
        LocalTime fromTime,
        LocalTime toTime,
        String reason
) {}
