package com.sukhamphysio;

import com.sukhamphysio.config.TimeConfig;
import com.sukhamphysio.dto.*;
import com.sukhamphysio.exception.SlotUnavailableException;
import com.sukhamphysio.model.Appointment;
import com.sukhamphysio.service.BookingService;
import com.sukhamphysio.service.SlotAvailabilityService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BookingConcurrencyAndIntegrationTest {

    @Autowired
    private BookingService bookingService;

    @Autowired
    private SlotAvailabilityService slotAvailabilityService;

    @Autowired
    private MockMvc mockMvc;

    private LocalDate nextWorkingDay() {
        LocalDate d = LocalDate.now(TimeConfig.CLINIC_ZONE).plusDays(2);
        while (d.getDayOfWeek() == DayOfWeek.SUNDAY) {
            d = d.plusDays(1);
        }
        return d;
    }

    @Test
    void concurrentBookingsForOverlappingSlotAllowOnlyOneWinner() throws Exception {
        LocalDate targetDate = nextWorkingDay();
        int threads = 2;
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Throwable> errors = Collections.synchronizedList(new ArrayList<>());
        List<PublicAppointmentDto> successes = Collections.synchronizedList(new ArrayList<>());

        Runnable task1 = () -> {
            ready.countDown();
            try {
                start.await();
                PublicAppointmentDto res = bookingService.createPublicBooking(new PublicBookingRequest(
                        "Ananya R", "9876543210", targetDate, LocalTime.of(11, 0), 45,
                        "Lower Back", "Sharp lower back pain when bending", true
                ));
                successes.add(res);
            } catch (Throwable t) {
                errors.add(t);
            }
        };

        Runnable task2 = () -> {
            ready.countDown();
            try {
                start.await();
                PublicAppointmentDto res = bookingService.createPublicBooking(new PublicBookingRequest(
                        "Karthik V", "9876543211", targetDate, LocalTime.of(11, 15), 30,
                        "Neck", "Stiff neck since yesterday", true
                ));
                successes.add(res);
            } catch (Throwable t) {
                errors.add(t);
            }
        };

        Future<?> f1 = executor.submit(task1);
        Future<?> f2 = executor.submit(task2);
        ready.await();
        start.countDown();
        f1.get(10, TimeUnit.SECONDS);
        f2.get(10, TimeUnit.SECONDS);
        executor.shutdown();

        assertEquals(1, successes.size(), "Exactly one concurrent overlapping booking must succeed");
        assertEquals(1, errors.size(), "Second overlapping booking must fail");
        assertInstanceOf(SlotUnavailableException.class, errors.getFirst());

        // Cancelling the winning booking immediately frees the slot
        PublicAppointmentDto winner = successes.getFirst();
        PublicAppointmentDto cancelled = bookingService.cancelPublicBooking(
                winner.id(), new PublicCancelRequest(winner.phone())
        );
        assertEquals(Appointment.Status.CANCELLED, cancelled.status());

        DaySlotsResponse refreshed = slotAvailabilityService.getAvailableSlots(targetDate, 30);
        boolean elevenAmFree = refreshed.morningSlots().stream()
                .filter(s -> s.startTime().equals(LocalTime.of(11, 0)))
                .findFirst()
                .orElseThrow()
                .available();
        assertTrue(elevenAmFree, "Cancelled slot must become immediately available");

        // Booking with empty description succeeds (description is optional)
        PublicAppointmentDto optionalDescBooking = bookingService.createPublicBooking(new PublicBookingRequest(
                "Vijay M", "9876543299", targetDate, LocalTime.of(12, 0), 30,
                "Knee", "", true
        ));
        assertNotNull(optionalDescBooking.id());
        assertEquals("", optionalDescBooking.description());
    }

    @Test
    void doctorEndpointsRequireJwtAndPublicLookupNeverExposesDoctorNotes() throws Exception {
        LocalDate targetDate = nextWorkingDay().plusDays(1);
        if (targetDate.getDayOfWeek() == DayOfWeek.SUNDAY) {
            targetDate = targetDate.plusDays(1);
        }

        // Doctor endpoint without token returns 401
        mockMvc.perform(get("/api/doctor/appointments"))
                .andExpect(status().isUnauthorized());

        // Doctor login succeeds with JWT
        String loginJson = "{\"email\":\"doctor@test.sukham.in\",\"password\":\"TestPassword123!\"}";
        String loginResp = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn().getResponse().getContentAsString();

        assertTrue(loginResp.contains("\"role\":\"ADMIN\""));

        // Create booking with doctor notes via DoctorBookingRequest
        bookingService.createDoctorBooking(new DoctorBookingRequest(
                "Meenakshi S", "9840123456", targetDate, LocalTime.of(18, 0), 30,
                "Knee", "Pain climbing stairs", Appointment.Source.PHONE, "Private clinical observation"
        ));

        // Public lookup returns appointment without doctorNotes
        mockMvc.perform(get("/api/public/appointments/lookup").param("phone", "9840123456"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.foundPatient").value(true))
                .andExpect(jsonPath("$.patientName").value("Meenakshi S"))
                .andExpect(jsonPath("$.appointments[0].doctorNotes").doesNotExist());

        // Doctor can mark patient rehab as COMPLETED manually via JWT-authenticated endpoint
        String token = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(loginResp).get("token").asText();
        DoctorAppointmentDto booked = bookingService.createDoctorBooking(new DoctorBookingRequest(
                "Sundar K", "9840998877", targetDate, LocalTime.of(19, 0), 30,
                "Shoulder", "Frozen shoulder rehab", Appointment.Source.PHONE, null
        ));
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/doctor/patients/" + booked.patientId() + "/rehab")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"treatmentStatus\":\"COMPLETED\",\"rehabPlan\":\"Frozen shoulder 10-day rehab\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.treatmentStatus").value("COMPLETED"))
                .andExpect(jsonPath("$.rehabCompletedDate").isNotEmpty());
    }
}
