package com.sukhamphysio.dto;

import com.sukhamphysio.model.Patient;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record UpdatePatientRehabRequest(
        @NotNull(message = "Treatment status is required")
        Patient.TreatmentStatus treatmentStatus,

        LocalDate rehabStartDate,

        @Size(max = 200, message = "Rehab plan must be at most 200 characters")
        String rehabPlan
) {}
