-- V4: Track patient rehabilitation progress and manual completion status

ALTER TABLE patients ADD COLUMN treatment_status VARCHAR(20) NOT NULL DEFAULT 'IN_REHAB';
ALTER TABLE patients ADD COLUMN rehab_start_date DATE NULL;
ALTER TABLE patients ADD COLUMN rehab_completed_date DATE NULL;
ALTER TABLE patients ADD COLUMN rehab_plan VARCHAR(200) NULL;

UPDATE patients
SET rehab_start_date = CAST(created_at AS DATE)
WHERE rehab_start_date IS NULL;
