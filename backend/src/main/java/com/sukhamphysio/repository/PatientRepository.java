package com.sukhamphysio.repository;

import com.sukhamphysio.model.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {
    Optional<Patient> findByPhone(String phone);

    @Query("SELECT p FROM Patient p WHERE LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%')) OR p.phone LIKE CONCAT('%', :q, '%') ORDER BY p.name ASC")
    List<Patient> searchByNameOrPhone(@Param("q") String query);

    List<Patient> findAllByOrderByNameAsc();
}
