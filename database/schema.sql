-- SUKHAM Physio Care - MySQL Schema (Asia/Kolkata)
-- Engine: InnoDB, Charset: utf8mb4 for English + Tamil Unicode support

CREATE DATABASE IF NOT EXISTS sukham_physio
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sukham_physio;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('ADMIN', 'STAFF') NOT NULL DEFAULT 'ADMIN',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS patients (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(15) NOT NULL UNIQUE,
  treatment_status ENUM('GENERAL', 'IN_REHAB', 'COMPLETED') NOT NULL DEFAULT 'GENERAL',
  rehab_start_date DATE NULL,
  rehab_completed_date DATE NULL,
  rehab_plan VARCHAR(200) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_patients_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS appointments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  patient_id BIGINT NOT NULL,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  duration_minutes INT NOT NULL,
  problem_area VARCHAR(80) NOT NULL,
  description VARCHAR(1000) NOT NULL,
  status ENUM('BOOKED', 'DONE', 'CANCELLED', 'NO_SHOW') NOT NULL DEFAULT 'BOOKED',
  source ENUM('ONLINE', 'PHONE') NOT NULL DEFAULT 'ONLINE',
  doctor_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE RESTRICT,
  CONSTRAINT chk_appointments_duration CHECK (duration_minutes IN (30, 45, 60)),
  CONSTRAINT chk_appointments_time CHECK (end_time > start_time),
  INDEX idx_appointments_date_status (date, status),
  INDEX idx_appointments_patient_date (patient_id, date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clinic_settings (
  id BIGINT PRIMARY KEY,
  morning_start TIME NULL,
  morning_end TIME NULL,
  evening_start TIME NULL,
  evening_end TIME NULL,
  sunday_morning_start TIME NULL,
  sunday_morning_end TIME NULL,
  block_minutes INT NOT NULL DEFAULT 15,
  off_days VARCHAR(100) NOT NULL DEFAULT '',
  clinic_name VARCHAR(120) NOT NULL DEFAULT 'SUKHAM Physio Care',
  address VARCHAR(300) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  maps_link VARCHAR(500) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_block_minutes CHECK (block_minutes IN (10, 15, 20, 30))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blocked_times (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  date DATE NOT NULL,
  from_time TIME NOT NULL,
  to_time TIME NOT NULL,
  reason VARCHAR(200) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_blocked_time_range CHECK (to_time > from_time),
  INDEX idx_blocked_times_date (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
