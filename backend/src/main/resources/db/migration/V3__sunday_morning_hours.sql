-- V3: Enable Sunday morning session (10:30 AM - 1:30 PM) and remove SUNDAY from default off_days

ALTER TABLE clinic_settings ADD COLUMN sunday_morning_start TIME NULL;
ALTER TABLE clinic_settings ADD COLUMN sunday_morning_end TIME NULL;

UPDATE clinic_settings
SET
  sunday_morning_start = '10:30:00',
  sunday_morning_end = '13:30:00',
  off_days = ''
WHERE id = 1;
