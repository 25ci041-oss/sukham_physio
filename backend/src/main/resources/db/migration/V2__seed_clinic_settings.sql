-- V2: Seed default clinic_settings row (no fake patients)
INSERT INTO clinic_settings (
  id,
  morning_start,
  morning_end,
  evening_start,
  evening_end,
  block_minutes,
  off_days,
  clinic_name,
  address,
  phone,
  maps_link
)
SELECT
  1,
  '10:30:00',
  '14:00:00',
  '18:00:00',
  '20:30:00',
  15,
  'SUNDAY',
  'SUKHAM Physio Care',
  '12, Anna Nagar East, Chennai, Tamil Nadu 600102',
  '+91 98400 00000',
  'https://maps.google.com/?q=SUKHAM+Physio+Care'
WHERE NOT EXISTS (SELECT 1 FROM clinic_settings WHERE id = 1);
