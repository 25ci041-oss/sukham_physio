package com.sukhamphysio.dto;

import java.time.LocalDate;

public record DashboardStatsDto(
        LocalDate date,
        long totalAppointments,
        long bookedCount,
        long doneCount,
        long cancelledCount,
        long noShowCount,
        long freeSlotsLeft
) {}
