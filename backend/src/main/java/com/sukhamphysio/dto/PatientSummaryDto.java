package com.sukhamphysio.dto;

import com.sukhamphysio.model.Patient;
import java.time.Instant;
import java.time.LocalDate;

public record PatientSummaryDto(
        Long id,
        String name,
        String phone,
        long totalVisits,
        Patient.TreatmentStatus treatmentStatus,
        LocalDate rehabStartDate,
        LocalDate rehabCompletedDate,
        String rehabPlan,
        String latestCause,
        long rehabDays,
        Instant createdAt
) {}
