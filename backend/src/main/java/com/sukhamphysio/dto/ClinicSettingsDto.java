package com.sukhamphysio.dto;

import jakarta.validation.constraints.*;
import java.time.LocalTime;
import java.util.List;

public record ClinicSettingsDto(
        LocalTime morningStart,
        LocalTime morningEnd,
        LocalTime eveningStart,
        LocalTime eveningEnd,
        LocalTime sundayMorningStart,
        LocalTime sundayMorningEnd,

        @NotNull(message = "Block size is required")
        @Min(value = 10)
        @Max(value = 30)
        Integer blockMinutes,

        @NotNull(message = "Off days list is required")
        List<String> offDays,

        @NotBlank(message = "Clinic name is required")
        @Size(max = 120)
        String clinicName,

        @NotBlank(message = "Address is required")
        @Size(max = 300)
        String address,

        @NotBlank(message = "Phone is required")
        @Size(max = 20)
        String phone,

        @NotBlank(message = "Google Maps link is required")
        @Size(max = 500)
        String mapsLink
) {}
