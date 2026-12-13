package com.sukhamphysio.service;

import com.sukhamphysio.dto.ClinicPublicInfoDto;
import com.sukhamphysio.dto.ClinicSettingsDto;
import com.sukhamphysio.exception.BadRequestException;
import com.sukhamphysio.exception.ResourceNotFoundException;
import com.sukhamphysio.model.ClinicSettings;
import com.sukhamphysio.repository.ClinicSettingsRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.*;

@Service
public class ClinicSettingsService {

    public static final long SETTINGS_ID = 1L;
    private static final Set<Integer> ALLOWED_BLOCK_MINUTES = Set.of(10, 15, 20, 30);

    private final ClinicSettingsRepository repository;

    public ClinicSettingsService(ClinicSettingsRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public ClinicSettings getSettingsEntity() {
        return repository.findById(SETTINGS_ID)
                .orElseThrow(() -> new ResourceNotFoundException("Clinic settings are not initialized."));
    }

    @Transactional(readOnly = true)
    public ClinicPublicInfoDto getPublicInfo() {
        ClinicSettings s = getSettingsEntity();
        return new ClinicPublicInfoDto(
                s.getClinicName(),
                s.getAddress(),
                s.getPhone(),
                s.getMapsLink(),
                s.getMorningStart(),
                s.getMorningEnd(),
                s.getEveningStart(),
                s.getEveningEnd(),
                s.getSundayMorningStart(),
                s.getSundayMorningEnd(),
                s.getBlockMinutes(),
                parseOffDays(s.getOffDays())
        );
    }

    @Transactional(readOnly = true)
    public ClinicSettingsDto getDoctorSettings() {
        ClinicSettings s = getSettingsEntity();
        return toDto(s);
    }

    @Transactional
    public ClinicSettingsDto updateSettings(ClinicSettingsDto dto) {
        validateSession(dto.morningStart(), dto.morningEnd(), "Morning");
        validateSession(dto.eveningStart(), dto.eveningEnd(), "Evening");
        validateSession(dto.sundayMorningStart(), dto.sundayMorningEnd(), "Sunday morning");
        if (dto.morningStart() == null && dto.eveningStart() == null) {
            throw new BadRequestException("At least one working session (morning or evening) must be configured.");
        }
        if (dto.morningEnd() != null && dto.eveningStart() != null && dto.morningEnd().isAfter(dto.eveningStart())) {
            throw new BadRequestException("Morning session must end before evening session starts.");
        }
        if (dto.blockMinutes() == null || !ALLOWED_BLOCK_MINUTES.contains(dto.blockMinutes())) {
            throw new BadRequestException("Block size must be 10, 15, 20, or 30 minutes.");
        }

        List<String> validOffDays = new ArrayList<>();
        if (dto.offDays() != null) {
            for (String day : dto.offDays()) {
                if (day == null || day.isBlank()) continue;
                String normalized = day.trim().toUpperCase(Locale.ROOT);
                try {
                    DayOfWeek.valueOf(normalized);
                } catch (IllegalArgumentException ex) {
                    throw new BadRequestException("Invalid day of week: " + day);
                }
                if (!validOffDays.contains(normalized)) {
                    validOffDays.add(normalized);
                }
            }
        }

        ClinicSettings settings = repository.findByIdForUpdate(SETTINGS_ID)
                .orElseThrow(() -> new ResourceNotFoundException("Clinic settings are not initialized."));

        settings.setMorningStart(dto.morningStart());
        settings.setMorningEnd(dto.morningEnd());
        settings.setEveningStart(dto.eveningStart());
        settings.setEveningEnd(dto.eveningEnd());
        settings.setSundayMorningStart(dto.sundayMorningStart());
        settings.setSundayMorningEnd(dto.sundayMorningEnd());
        settings.setBlockMinutes(dto.blockMinutes());
        settings.setOffDays(String.join(",", validOffDays));
        settings.setClinicName(InputSanitizer.cleanText(dto.clinicName(), 120));
        settings.setAddress(InputSanitizer.cleanText(dto.address(), 300));
        settings.setPhone(InputSanitizer.cleanText(dto.phone(), 20));
        settings.setMapsLink(InputSanitizer.cleanText(dto.mapsLink(), 500));

        return toDto(repository.save(settings));
    }

    public static List<String> parseOffDays(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(s -> s.toUpperCase(Locale.ROOT))
                .distinct()
                .toList();
    }

    private void validateSession(LocalTime start, LocalTime end, String label) {
        if ((start == null) != (end == null)) {
            throw new BadRequestException(label + " session requires both start and end times.");
        }
        if (start != null && !end.isAfter(start)) {
            throw new BadRequestException(label + " end time must be after start time.");
        }
    }

    private ClinicSettingsDto toDto(ClinicSettings s) {
        return new ClinicSettingsDto(
                s.getMorningStart(),
                s.getMorningEnd(),
                s.getEveningStart(),
                s.getEveningEnd(),
                s.getSundayMorningStart(),
                s.getSundayMorningEnd(),
                s.getBlockMinutes(),
                parseOffDays(s.getOffDays()),
                s.getClinicName(),
                s.getAddress(),
                s.getPhone(),
                s.getMapsLink()
        );
    }
}
