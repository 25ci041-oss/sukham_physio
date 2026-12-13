package com.sukhamphysio.dto;

import java.time.LocalTime;

public record SlotDto(
        LocalTime startTime,
        LocalTime endTime,
        String session,
        boolean available,
        String reason
) {}
