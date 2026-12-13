package com.sukhamphysio.repository;

import com.sukhamphysio.model.Appointment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM Appointment a WHERE a.date = :date AND a.status IN :blockingStatuses AND a.startTime < :endTime AND a.endTime > :startTime AND (:excludeId IS NULL OR a.id <> :excludeId)")
    List<Appointment> findOverlappingForUpdate(
            @Param("date") LocalDate date,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("blockingStatuses") Collection<Appointment.Status> blockingStatuses,
            @Param("excludeId") Long excludeId
    );

    List<Appointment> findByDateAndStatusInOrderByStartTimeAsc(LocalDate date, Collection<Appointment.Status> statuses);

    @Query("SELECT a FROM Appointment a JOIN FETCH a.patient p WHERE a.date BETWEEN :startDate AND :endDate ORDER BY a.date ASC, a.startTime ASC")
    List<Appointment> findByDateRangeWithPatient(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT a FROM Appointment a JOIN FETCH a.patient p WHERE p.phone = :phone ORDER BY a.date DESC, a.startTime DESC")
    List<Appointment> findByPatientPhoneWithPatient(@Param("phone") String phone);

    @Query("SELECT a FROM Appointment a JOIN FETCH a.patient p WHERE p.id = :patientId ORDER BY a.date DESC, a.startTime DESC")
    List<Appointment> findByPatientIdWithPatient(@Param("patientId") Long patientId);

    @Query("SELECT a FROM Appointment a JOIN FETCH a.patient p WHERE a.id = :id")
    Optional<Appointment> findByIdWithPatient(@Param("id") Long id);

    @Query("SELECT a FROM Appointment a WHERE a.date = :date")
    List<Appointment> findAllByDate(@Param("date") LocalDate date);
}
