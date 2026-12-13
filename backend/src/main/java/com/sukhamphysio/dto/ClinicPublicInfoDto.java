package com.sukhamphysio.dto;

import java.time.LocalTime;
import java.util.List;

public record ClinicPublicInfoDto(
        String clinicName,
        String address,
        String phone,
        String mapsLink,
        LocalTime morningStart,
        LocalTime morningEnd,
        LocalTime eveningStart,
        LocalTime eveningEnd,
        LocalTime sundayMorningStart,
        LocalTime sundayMorningEnd,
        int blockMinutes,
        List<String> offDays
) {}
