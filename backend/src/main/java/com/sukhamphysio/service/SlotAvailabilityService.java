package com.sukhamphysio.service;

import com.sukhamphysio.dto.DaySlotsResponse;
import com.sukhamphysio.dto.SlotDto;
import com.sukhamphysio.exception.BadRequestException;
import com.sukhamphysio.exception.SlotUnavailableException;
import com.sukhamphysio.model.Appointment;
import com.sukhamphysio.model.BlockedTime;
import com.sukhamphysio.model.ClinicSettings;
import com.sukhamphysio.repository.AppointmentRepository;
import com.sukhamphysio.repository.BlockedTimeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class SlotAvailabilityService {

    public static final Set<Integer> ALLOWED_DURATIONS = Set.of(30, 45, 60);
    public static final Set<Appointment.Status> BLOCKING_STATUSES = Set.of(
            Appointment.Status.BOOKED,
            Appointment.Status.DONE
    );

    private final ClinicSettingsService settingsService;
    private final AppointmentRepository appointmentRepository;
    private final BlockedTimeRepository blockedTimeRepository;
    private final Clock clinicClock;

    public SlotAvailabilityService(
            ClinicSettingsService settingsService,
            AppointmentRepository appointmentRepository,
            BlockedTimeRepository blockedTimeRepository,
            Clock clinicClock
    ) {
        this.settingsService = settingsService;
        this.appointmentRepository = appointmentRepository;
        this.blockedTimeRepository = blockedTimeRepository;
        this.clinicClock = clinicClock;
    }

    @Transactional(readOnly = true)
    public DaySlotsResponse getAvailableSlots(LocalDate date, int durationMinutes) {
        validateDuration(durationMinutes);
        ClinicSettings settings = settingsService.getSettingsEntity();
        List<Appointment> activeAppointments = appointmentRepository
                .findByDateAndStatusInOrderByStartTimeAsc(date, BLOCKING_STATUSES);
        List<BlockedTime> blockedTimes = blockedTimeRepository.findByDateOrderByFromTimeAsc(date);

        return computeDaySlots(date, durationMinutes, settings, activeAppointments, blockedTimes, LocalDateTime.now(clinicClock));
    }

    public DaySlotsResponse computeDaySlots(
            LocalDate date,
            int durationMinutes,
            ClinicSettings settings,
            List<Appointment> activeAppointments,
            List<BlockedTime> blockedTimes,
            LocalDateTime nowInClinicZone
    ) {
        validateDuration(durationMinutes);
        boolean offDay = isOffDay(date, settings);
        if (offDay) {
            return new DaySlotsResponse(date, durationMinutes, true, List.of(), List.of());
        }

        DaySessions sessions = resolveSessionsForDate(date, settings);

        List<SlotDto> morning = buildSessionSlots(
                date, sessions.morningStart(), sessions.morningEnd(),
                settings.getBlockMinutes(), durationMinutes, "MORNING",
                activeAppointments, blockedTimes, nowInClinicZone
        );
        List<SlotDto> evening = buildSessionSlots(
                date, sessions.eveningStart(), sessions.eveningEnd(),
                settings.getBlockMinutes(), durationMinutes, "EVENING",
                activeAppointments, blockedTimes, nowInClinicZone
        );

        return new DaySlotsResponse(date, durationMinutes, false, morning, evening);
    }

    public void validateSlotForBooking(
            LocalDate date,
            LocalTime startTime,
            int durationMinutes,
            ClinicSettings settings,
            List<Appointment> overlappingAppointments,
            List<BlockedTime> overlappingBlockedTimes
    ) {
        validateSlotForBooking(
                date,
                startTime,
                durationMinutes,
                settings,
                overlappingAppointments,
                overlappingBlockedTimes,
                LocalDateTime.now(clinicClock)
        );
    }

    public void validateSlotForBooking(
            LocalDate date,
            LocalTime startTime,
            int durationMinutes,
            ClinicSettings settings,
            List<Appointment> overlappingAppointments,
            List<BlockedTime> overlappingBlockedTimes,
            LocalDateTime nowInClinicZone
    ) {
        validateDuration(durationMinutes);

        LocalDateTime requestedStart = LocalDateTime.of(date, startTime);
        if (!requestedStart.isAfter(nowInClinicZone)) {
            throw new BadRequestException("Appointments cannot be booked in the past.");
        }

        if (isOffDay(date, settings)) {
            throw new SlotUnavailableException("The clinic is closed on " + date.getDayOfWeek().name().toLowerCase() + ".");
        }

        LocalTime endTime = startTime.plusMinutes(durationMinutes);
        if (!endTime.isAfter(startTime)) {
            throw new BadRequestException("Invalid appointment time range.");
        }

        DaySessions sessions = resolveSessionsForDate(date, settings);
        boolean fitsMorning = fitsWithinSession(startTime, endTime, sessions.morningStart(), sessions.morningEnd(), settings.getBlockMinutes());
        boolean fitsEvening = fitsWithinSession(startTime, endTime, sessions.eveningStart(), sessions.eveningEnd(), settings.getBlockMinutes());

        if (!fitsMorning && !fitsEvening) {
            throw new SlotUnavailableException("Selected time and duration do not fit within clinic session hours.");
        }

        if (!overlappingBlockedTimes.isEmpty()) {
            throw new SlotUnavailableException("Selected time overlaps a blocked clinic interval. Please pick another slot.");
        }

        if (!overlappingAppointments.isEmpty()) {
            throw new SlotUnavailableException("This time slot was just booked. Please choose another available time.");
        }
    }

    public record DaySessions(LocalTime morningStart, LocalTime morningEnd, LocalTime eveningStart, LocalTime eveningEnd) {}

    public static DaySessions resolveSessionsForDate(LocalDate date, ClinicSettings settings) {
        if (date.getDayOfWeek() == DayOfWeek.SUNDAY) {
            return new DaySessions(settings.getSundayMorningStart(), settings.getSundayMorningEnd(), null, null);
        }
        return new DaySessions(
                settings.getMorningStart(),
                settings.getMorningEnd(),
                settings.getEveningStart(),
                settings.getEveningEnd()
        );
    }

    public static boolean isOffDay(LocalDate date, ClinicSettings settings) {
        List<String> offDays = ClinicSettingsService.parseOffDays(settings.getOffDays());
        return offDays.contains(date.getDayOfWeek().name());
    }

    public static boolean fitsWithinSession(
            LocalTime startTime,
            LocalTime endTime,
            LocalTime sessionStart,
            LocalTime sessionEnd,
            int blockMinutes
    ) {
        if (sessionStart == null || sessionEnd == null) {
            return false;
        }
        if (startTime.isBefore(sessionStart) || endTime.isAfter(sessionEnd)) {
            return false;
        }
        long minutesFromStart = ChronoUnit.MINUTES.between(sessionStart, startTime);
        return minutesFromStart >= 0 && minutesFromStart % blockMinutes == 0;
    }

    public static boolean overlaps(LocalTime startA, LocalTime endA, LocalTime startB, LocalTime endB) {
        return startA.isBefore(endB) && endA.isAfter(startB);
    }

    public static void validateDuration(int durationMinutes) {
        if (!ALLOWED_DURATIONS.contains(durationMinutes)) {
            throw new BadRequestException("Duration must be 30, 45, or 60 minutes.");
        }
    }

    private List<SlotDto> buildSessionSlots(
            LocalDate date,
            LocalTime sessionStart,
            LocalTime sessionEnd,
            int blockMinutes,
            int durationMinutes,
            String sessionName,
            List<Appointment> activeAppointments,
            List<BlockedTime> blockedTimes,
            LocalDateTime nowInClinicZone
    ) {
        List<SlotDto> slots = new ArrayList<>();
        if (sessionStart == null || sessionEnd == null || !sessionEnd.isAfter(sessionStart)) {
            return slots;
        }

        LocalTime cursor = sessionStart;
        while (cursor.plusMinutes(blockMinutes).compareTo(sessionEnd) <= 0) {
            LocalTime candidateEnd = cursor.plusMinutes(durationMinutes);
            LocalDateTime candidateDateTime = LocalDateTime.of(date, cursor);

            String reason = "AVAILABLE";
            boolean available = true;

            if (!candidateDateTime.isAfter(nowInClinicZone)) {
                available = false;
                reason = "PAST";
            } else if (candidateEnd.isAfter(sessionEnd) || !candidateEnd.isAfter(cursor)) {
                available = false;
                reason = "INSUFFICIENT_TIME";
            } else {
                final LocalTime slotStart = cursor;
                boolean hasApptOverlap = activeAppointments.stream()
                        .anyMatch(a -> overlaps(slotStart, candidateEnd, a.getStartTime(), a.getEndTime()));
                if (hasApptOverlap) {
                    available = false;
                    reason = "BOOKED";
                } else {
                    boolean hasBlockOverlap = blockedTimes.stream()
                            .anyMatch(b -> overlaps(slotStart, candidateEnd, b.getFromTime(), b.getToTime()));
                    if (hasBlockOverlap) {
                        available = false;
                        reason = "BLOCKED";
                    }
                }
            }

            slots.add(new SlotDto(
                    cursor,
                    candidateEnd.isAfter(sessionEnd) ? sessionEnd : candidateEnd,
                    sessionName,
                    available,
                    reason
            ));
            cursor = cursor.plusMinutes(blockMinutes);
        }
        return slots;
    }
}
