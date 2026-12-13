package com.sukhamphysio.dto;

import java.util.List;

public record PatientHistoryDto(
        PatientSummaryDto patient,
        List<DoctorAppointmentDto> appointments
) {}
