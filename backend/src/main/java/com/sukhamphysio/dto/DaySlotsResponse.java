package com.sukhamphysio.dto;

import java.time.LocalDate;
import java.util.List;

public record DaySlotsResponse(
        LocalDate date,
        int durationMinutes,
        boolean offDay,
        List<SlotDto> morningSlots,
        List<SlotDto> eveningSlots
) {}
