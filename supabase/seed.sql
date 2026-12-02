-- ==============================================================================
-- HemaLink Synthetic Seed Data (Run after creating auth users or adapt UUIDs)
-- Contains zero real donor or patient data.
-- ==============================================================================

insert into public.system_settings (
  organization_name,
  country_code,
  currency_code,
  date_format,
  timezone,
  support_email,
  support_phone,
  urgent_hotline,
  low_stock_threshold,
  expiry_warning_days
) values (
  'HemaLink Regional Blood Network',
  'US',
  'USD',
  'YYYY-MM-DD',
  'America/New_York',
  'support@hemalink.example.org',
  '+1 (800) 555-0140',
  '+1 (800) 555-0199',
  4,
  5
) on conflict do nothing;

insert into public.donation_centers (
  id, name, center_type, address, city, region, postal_code, phone, operating_hours, drive_date, daily_capacity, is_active
) values
  ('11111111-1111-1111-1111-111111111101', 'HemaLink Central Donor Hub', 'fixed_center', '420 Meridian Health Plaza, Suite 100', 'Boston', 'Northeast Metro', '02115', '+1 (617) 555-0112', 'Mon–Sat · 07:30–19:00', null, 48, true),
  ('11111111-1111-1111-1111-111111111102', 'Cambridge Riverfront Blood Center', 'fixed_center', '88 Charles Park Way', 'Cambridge', 'Northeast Metro', '02142', '+1 (617) 555-0148', 'Tue–Sun · 08:00–17:30', null, 32, true),
  ('11111111-1111-1111-1111-111111111103', 'Worcester Regional Collection Annex', 'fixed_center', '150 Lincoln Ave', 'Worcester', 'Central Mass', '01605', '+1 (508) 555-0183', 'Mon–Fri · 08:00–16:30', null, 24, true),
  ('11111111-1111-1111-1111-111111111104', 'Civic Commons Mobile Blood Drive', 'mobile_drive', '1 City Hall Square (North Pavilion)', 'Boston', 'Northeast Metro', '02201', '+1 (617) 555-0190', 'Drive Day · 09:00–15:30', current_date + 4, 28, true),
  ('11111111-1111-1111-1111-111111111105', 'Northshore University Campus Drive', 'mobile_drive', '75 Harbor Academic Quad', 'Salem', 'North Shore', '01970', '+1 (978) 555-0174', 'Drive Day · 10:00–16:00', current_date + 9, 36, true)
on conflict (id) do nothing;

insert into public.hospitals (
  id, name, facility_code, address, city, region, contact_phone, transfusion_lab_email, approval_status
) values
  ('22222222-2222-2222-2222-222222222201', 'St. Jude Regional Medical Center', 'HOSP-SJ-104', '900 Cathedral Medical Blvd', 'Boston', 'Northeast Metro', '+1 (617) 555-0210', 'bloodbank@stjude.example.org', 'approved'),
  ('22222222-2222-2222-2222-222222222202', 'Harborview Community Clinic', 'HOSP-HV-209', '210 Piermont Rd', 'Salem', 'North Shore', '+1 (978) 555-0244', 'lab@harborview.example.org', 'pending')
on conflict (id) do nothing;
