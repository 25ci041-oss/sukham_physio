package com.sukhamphysio.repository;

import com.sukhamphysio.model.BlockedTime;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public interface BlockedTimeRepository extends JpaRepository<BlockedTime, Long> {

    List<BlockedTime> findByDateOrderByFromTimeAsc(LocalDate date);

    List<BlockedTime> findByDateBetweenOrderByDateAscFromTimeAsc(LocalDate startDate, LocalDate endDate);

    @Query("SELECT b FROM BlockedTime b WHERE b.date = :date AND b.fromTime < :endTime AND b.toTime > :startTime")
    List<BlockedTime> findOverlapping(
            @Param("date") LocalDate date,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime
    );
}
