package com.sukhamphysio.repository;

import com.sukhamphysio.model.ClinicSettings;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ClinicSettingsRepository extends JpaRepository<ClinicSettings, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM ClinicSettings c WHERE c.id = :id")
    Optional<ClinicSettings> findByIdForUpdate(@Param("id") Long id);
}
