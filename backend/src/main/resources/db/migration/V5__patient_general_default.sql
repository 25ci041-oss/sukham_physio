-- V5: Default new patients to GENERAL until doctor chooses Move to Rehab or Completed

ALTER TABLE patients ALTER COLUMN treatment_status SET DEFAULT 'GENERAL';
