package com.sukhamphysio;

import com.sukhamphysio.config.TimeConfig;
import com.sukhamphysio.dto.DaySlotsResponse;
import com.sukhamphysio.dto.SlotDto;
import com.sukhamphysio.exception.BadRequestException;
import com.sukhamphysio.exception.SlotUnavailableException;
import com.sukhamphysio.model.Appointment;
import com.sukhamphysio.model.BlockedTime;
import com.sukhamphysio.model.ClinicSettings;
import com.sukhamphysio.service.SlotAvailabilityService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.*;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SlotAvailabilityServiceTest {

    private SlotAvailabilityService service;
    private ClinicSettings defaultSettings;
    private LocalDate futureMonday;
    private LocalDate futureSunday;
    private LocalDateTime fixedNow;

    @BeforeEach
    void setUp() {
        fixedNow = LocalDateTime.of(2026, 12, 14, 9, 0); // Monday 09:00 IST
        Clock fixedClock = Clock.fixed(fixedNow.atZone(TimeConfig.CLINIC_ZONE).toInstant(), TimeConfig.CLINIC_ZONE);
        service = new SlotAvailabilityService(null, null, null, fixedClock);

        defaultSettings = new ClinicSettings();
        defaultSettings.setId(1L);
        defaultSettings.setMorningStart(LocalTime.of(10, 30));
        defaultSettings.setMorningEnd(LocalTime.of(14, 0));
        defaultSettings.setEveningStart(LocalTime.of(18, 0));
        defaultSettings.setEveningEnd(LocalTime.of(20, 30));
        defaultSettings.setSundayMorningStart(LocalTime.of(10, 30));
        defaultSettings.setSundayMorningEnd(LocalTime.of(13, 30));
        defaultSettings.setBlockMinutes(15);
        defaultSettings.setOffDays("SUNDAY");

        futureMonday = LocalDate.of(2026, 12, 14);
        futureSunday = LocalDate.of(2026, 12, 20);
    }

    @Test
    void generatesMorningAndEveningSlotsRespectingDurationFit() {
        DaySlotsResponse slots30 = service.computeDaySlots(
                futureMonday, 30, defaultSettings, List.of(), List.of(), fixedNow
        );
        assertFalse(slots30.offDay());
        // Morning: 10:30 to 13:30 available (13:45 is INSUFFICIENT_TIME for 30 min)
        SlotDto firstMorning = slots30.morningSlots().getFirst();
        assertEquals(LocalTime.of(10, 30), firstMorning.startTime());
        assertTrue(firstMorning.available());

        SlotDto lastBookableMorning = slots30.morningSlots().stream()
                .filter(SlotDto::available)
                .reduce((a, b) -> b)
                .orElseThrow();
        assertEquals(LocalTime.of(13, 30), lastBookableMorning.startTime());
        assertEquals(LocalTime.of(14, 0), lastBookableMorning.endTime());

        SlotDto tooLateMorning = slots30.morningSlots().stream()
                .filter(s -> s.startTime().equals(LocalTime.of(13, 45)))
                .findFirst()
                .orElseThrow();
        assertFalse(tooLateMorning.available());
        assertEquals("INSUFFICIENT_TIME", tooLateMorning.reason());

        // Evening 60-min duration: 19:30 fits (19:30-20:30), 19:45 does not
        DaySlotsResponse slots60 = service.computeDaySlots(
                futureMonday, 60, defaultSettings, List.of(), List.of(), fixedNow
        );
        SlotDto lastBookableEvening60 = slots60.eveningSlots().stream()
                .filter(SlotDto::available)
                .reduce((a, b) -> b)
                .orElseThrow();
        assertEquals(LocalTime.of(19, 30), lastBookableEvening60.startTime());
    }

    @Test
    void bookedAppointmentBlocksOnlyOverlappingSlotsAndAllowsAdjacentSlots() {
        Appointment existing = new Appointment();
        existing.setDate(futureMonday);
        existing.setStartTime(LocalTime.of(11, 0));
        existing.setEndTime(LocalTime.of(11, 45));
        existing.setDurationMinutes(45);
        existing.setStatus(Appointment.Status.BOOKED);

        DaySlotsResponse slots30 = service.computeDaySlots(
                futureMonday, 30, defaultSettings, List.of(existing), List.of(), fixedNow
        );

        // 10:30-11:00 is adjacent BEFORE -> available
        assertTrue(findSlot(slots30.morningSlots(), LocalTime.of(10, 30)).available());
        // 10:45-11:15 overlaps -> BOOKED
        SlotDto s1045 = findSlot(slots30.morningSlots(), LocalTime.of(10, 45));
        assertFalse(s1045.available());
        assertEquals("BOOKED", s1045.reason());
        // 11:00, 11:15, 11:30 overlap -> BOOKED
        assertFalse(findSlot(slots30.morningSlots(), LocalTime.of(11, 0)).available());
        assertFalse(findSlot(slots30.morningSlots(), LocalTime.of(11, 15)).available());
        assertFalse(findSlot(slots30.morningSlots(), LocalTime.of(11, 30)).available());
        // 11:45-12:15 is adjacent AFTER -> available
        assertTrue(findSlot(slots30.morningSlots(), LocalTime.of(11, 45)).available());
    }

    @Test
    void blockedTimePreventsOverlappingSlots() {
        BlockedTime block = new BlockedTime();
        block.setDate(futureMonday);
        block.setFromTime(LocalTime.of(18, 30));
        block.setToTime(LocalTime.of(19, 30));
        block.setReason("Clinic maintenance");

        DaySlotsResponse slots30 = service.computeDaySlots(
                futureMonday, 30, defaultSettings, List.of(), List.of(block), fixedNow
        );

        assertTrue(findSlot(slots30.eveningSlots(), LocalTime.of(18, 0)).available());
        SlotDto s1815 = findSlot(slots30.eveningSlots(), LocalTime.of(18, 15));
        assertFalse(s1815.available());
        assertEquals("BLOCKED", s1815.reason());
        assertFalse(findSlot(slots30.eveningSlots(), LocalTime.of(19, 0)).available());
        assertTrue(findSlot(slots30.eveningSlots(), LocalTime.of(19, 30)).available());
    }

    @Test
    void offDayReturnsEmptySlotsAndRejectsValidation() {
        DaySlotsResponse sunday = service.computeDaySlots(
                futureSunday, 30, defaultSettings, List.of(), List.of(), fixedNow
        );
        assertTrue(sunday.offDay());
        assertTrue(sunday.morningSlots().isEmpty());
        assertTrue(sunday.eveningSlots().isEmpty());

        assertThrows(SlotUnavailableException.class, () ->
                service.validateSlotForBooking(
                        futureSunday, LocalTime.of(11, 0), 30,
                        defaultSettings, List.of(), List.of(), fixedNow
                )
        );
    }

    @Test
    void rejectsPastSlotsAndUnalignedGridTimes() {
        LocalDateTime laterToday = LocalDateTime.of(2026, 12, 14, 11, 10);
        // 11:00 is in the past relative to 11:10
        assertThrows(BadRequestException.class, () ->
                service.validateSlotForBooking(
                        futureMonday, LocalTime.of(11, 0), 30,
                        defaultSettings, List.of(), List.of(), laterToday
                )
        );

        // 11:20 is not aligned to 15-min grid from 10:30
        assertThrows(SlotUnavailableException.class, () ->
                service.validateSlotForBooking(
                        futureMonday, LocalTime.of(11, 20), 30,
                        defaultSettings, List.of(), List.of(), fixedNow
                )
        );

        // 13:45 + 30 min = 14:15 exceeds morning end 14:00
        assertThrows(SlotUnavailableException.class, () ->
                service.validateSlotForBooking(
                        futureMonday, LocalTime.of(13, 45), 30,
                        defaultSettings, List.of(), List.of(), fixedNow
                )
        );
    }

    @Test
    void sundayOpenMorningOnlyUntilOneThirtyWhenNotMarkedOffDay() {
        defaultSettings.setOffDays("");

        DaySlotsResponse sunday = service.computeDaySlots(
                futureSunday, 30, defaultSettings, List.of(), List.of(), fixedNow
        );
        assertFalse(sunday.offDay());
        assertTrue(sunday.eveningSlots().isEmpty(), "Sunday evening must be closed");

        SlotDto first = sunday.morningSlots().getFirst();
        assertEquals(LocalTime.of(10, 30), first.startTime());
        assertTrue(first.available());

        SlotDto lastBookable = sunday.morningSlots().stream()
                .filter(SlotDto::available)
                .reduce((a, b) -> b)
                .orElseThrow();
        assertEquals(LocalTime.of(13, 0), lastBookable.startTime());
        assertEquals(LocalTime.of(13, 30), lastBookable.endTime());

        // 13:15 + 30m = 13:45 exceeds Sunday 13:30 closing
        assertThrows(SlotUnavailableException.class, () ->
                service.validateSlotForBooking(
                        futureSunday, LocalTime.of(13, 15), 30,
                        defaultSettings, List.of(), List.of(), fixedNow
                )
        );

        // Evening on Sunday is rejected
        assertThrows(SlotUnavailableException.class, () ->
                service.validateSlotForBooking(
                        futureSunday, LocalTime.of(18, 0), 30,
                        defaultSettings, List.of(), List.of(), fixedNow
                )
        );
    }

    @Test
    void respectsCustomEditedSettings() {
        defaultSettings.setBlockMinutes(20);
        defaultSettings.setMorningStart(LocalTime.of(9, 0));
        defaultSettings.setMorningEnd(LocalTime.of(12, 0));
        defaultSettings.setOffDays("SUNDAY,WEDNESDAY");

        LocalDate wednesday = LocalDate.of(2026, 12, 16);
        DaySlotsResponse wedSlots = service.computeDaySlots(
                wednesday, 30, defaultSettings, List.of(), List.of(), fixedNow
        );
        assertTrue(wedSlots.offDay());

        LocalDate tuesday = LocalDate.of(2026, 12, 15);
        DaySlotsResponse tueSlots = service.computeDaySlots(
                tuesday, 30, defaultSettings, List.of(), List.of(), fixedNow
        );
        assertEquals(LocalTime.of(9, 0), tueSlots.morningSlots().get(0).startTime());
        assertEquals(LocalTime.of(9, 20), tueSlots.morningSlots().get(1).startTime());
    }

    private SlotDto findSlot(List<SlotDto> slots, LocalTime start) {
        return slots.stream()
                .filter(s -> s.startTime().equals(start))
                .findFirst()
                .orElseThrow();
    }
}
