-- SUKHAM Physio Care - Seed Data (clinic_settings only; no fake patients)
INSERT INTO clinic_settings (
  id,
  morning_start,
  morning_end,
  evening_start,
  evening_end,
  sunday_morning_start,
  sunday_morning_end,
  block_minutes,
  off_days,
  clinic_name,
  address,
  phone,
  maps_link
) VALUES (
  1,
  '10:30:00',
  '14:00:00',
  '18:00:00',
  '20:30:00',
  '10:30:00',
  '13:30:00',
  15,
  '',
  'SUKHAM Physio Care',
  '12, Anna Nagar East, Chennai, Tamil Nadu 600102',
  '+91 98400 00000',
  'https://maps.google.com/?q=SUKHAM+Physio+Care'
)
ON DUPLICATE KEY UPDATE
  clinic_name = VALUES(clinic_name);
