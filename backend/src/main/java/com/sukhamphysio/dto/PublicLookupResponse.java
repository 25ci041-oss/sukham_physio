package com.sukhamphysio.dto;

import java.util.List;

public record PublicLookupResponse(
        boolean foundPatient,
        String patientName,
        List<PublicAppointmentDto> appointments
) {}
