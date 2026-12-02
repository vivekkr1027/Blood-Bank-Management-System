-- ==============================================================================
-- HemaLink Blood Bank Management Platform — Initial PostgreSQL / Supabase Schema
-- ==============================================================================

create extension if not exists "pgcrypto";

-- Custom enums
create type user_role as enum ('donor', 'hospital', 'staff', 'admin');
create type approval_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type blood_group as enum ('O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+');
create type blood_component as enum ('WB', 'RBC', 'PLT', 'FFP', 'CRYO');
create type appointment_status as enum ('scheduled', 'confirmed', 'checked_in', 'completed', 'cancelled', 'no_show');
create type screening_status as enum ('pending_screening', 'cleared', 'reactive_hold');
create type unit_status as enum ('quarantined', 'available', 'reserved', 'dispatched', 'returned', 'discarded', 'expired');
create type request_urgency as enum ('routine', 'urgent', 'massive_transfusion');
create type request_status as enum ('submitted', 'under_review', 'partially_allocated', 'confirmed', 'dispatched', 'fulfilled', 'cancelled', 'declined');
create type notification_channel as enum ('in_app', 'email', 'sms');

-- 1. Organization / Regional Configuration (single-row config)
create table if not exists public.system_settings (
  id uuid primary key default gen_random_uuid(),
  organization_name text not null default 'HemaLink Regional Blood Network',
  country_code text not null default 'US',
  currency_code text not null default 'USD',
  date_format text not null default 'YYYY-MM-DD',
  timezone text not null default 'America/New_York',
  support_email text not null default 'support@hemalink.example.org',
  support_phone text not null default '+1 (800) 555-0140',
  urgent_hotline text not null default '+1 (800) 555-0199',
  regulatory_label text not null default 'Configurable Regional Blood Establishment Framework',
  regulatory_disclaimer text not null default 'Regional settings are configurable for operational display. Legal and regulatory compliance must be independently verified by the operating organization.',
  low_stock_threshold integer not null default 5,
  expiry_warning_days integer not null default 5,
  email_provider_mode text not null default 'demo',
  sms_provider_mode text not null default 'demo',
  updated_at timestamptz not null default now()
);

-- 2. Hospitals / Clinics
create table if not exists public.hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  facility_code text not null unique,
  address text not null,
  city text not null,
  region text not null,
  contact_phone text not null,
  transfusion_lab_email text not null,
  approval_status approval_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Profiles (linked 1:1 to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role user_role not null default 'donor',
  approval_status approval_status not null default 'approved',
  phone text,
  preferred_channel notification_channel not null default 'email',
  hospital_id uuid references public.hospitals(id) on delete set null,
  blood_group blood_group,
  preferred_center_id uuid,
  consent_communications boolean not null default true,
  consent_research_anonymized boolean not null default false,
  consent_emergency_recall boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Donation Centers & Mobile Drives
create table if not exists public.donation_centers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  center_type text not null check (center_type in ('fixed_center', 'mobile_drive')),
  address text not null,
  city text not null,
  region text not null,
  postal_code text,
  phone text not null,
  operating_hours text not null,
  drive_date date,
  daily_capacity integer not null default 30,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Donor Appointments
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.profiles(id) on delete cascade,
  center_id uuid not null references public.donation_centers(id) on delete restrict,
  component_preference blood_component not null default 'WB',
  scheduled_date date not null,
  time_slot text not null,
  status appointment_status not null default 'scheduled',
  reminder_sent boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Donor Eligibility Self-Check Submissions (Guidance only; never automated clearance)
create table if not exists public.eligibility_checks (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.profiles(id) on delete cascade,
  age_confirmed boolean not null,
  weight_confirmed boolean not null,
  feeling_well boolean not null,
  recent_donation_within_56_days boolean not null,
  recent_tattoo_or_travel_flag boolean not null,
  guidance_outcome text not null check (guidance_outcome in ('likely_eligible_pending_staff_review', 'deferral_likely_consult_staff')),
  created_at timestamptz not null default now()
);

-- 7. Blood Inventory Units
create table if not exists public.inventory_units (
  id uuid primary key default gen_random_uuid(),
  unit_code text not null unique,
  donor_id uuid references public.profiles(id) on delete set null,
  center_id uuid not null references public.donation_centers(id) on delete restrict,
  blood_group blood_group not null,
  component blood_component not null,
  volume_ml integer not null default 450,
  collection_date date not null,
  expiry_date date not null,
  storage_location text not null,
  screening_status screening_status not null default 'pending_screening',
  status unit_status not null default 'quarantined',
  reserved_for_request_id uuid,
  discard_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Hospital Blood Requests
create table if not exists public.blood_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text not null unique,
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  requested_by uuid not null references public.profiles(id) on delete restrict,
  blood_group blood_group not null,
  component blood_component not null,
  quantity_units integer not null check (quantity_units > 0 and quantity_units <= 50),
  allocated_units integer not null default 0,
  urgency request_urgency not null default 'routine',
  delivery_location text not null,
  required_by timestamptz not null,
  status request_status not null default 'submitted',
  clinical_notes text,
  staff_verification_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Request Messages (Hospital <-> Staff Communication)
create table if not exists public.request_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.blood_requests(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete restrict,
  sender_role user_role not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- 10. Notifications (Never store sensitive clinical/donor PHI in preview_text)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid references public.profiles(id) on delete cascade,
  recipient_role user_role,
  channel notification_channel not null default 'in_app',
  category text not null,
  title text not null,
  preview_text text not null,
  delivery_status text not null default 'delivered_in_app',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 11. Audit Logs (Immutable event trail)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

-- ==============================================================================
-- Row-Level Security (RLS)
-- ==============================================================================
alter table public.system_settings enable row level security;
alter table public.hospitals enable row level security;
alter table public.profiles enable row level security;
alter table public.donation_centers enable row level security;
alter table public.appointments enable row level security;
alter table public.eligibility_checks enable row level security;
alter table public.inventory_units enable row level security;
alter table public.blood_requests enable row level security;
alter table public.request_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- Helper functions for RLS
create or replace function public.current_user_role()
returns user_role
language sql
stable
security definer
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_approved_staff_or_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('staff', 'admin')
      and approval_status = 'approved'
  );
$$;

create or replace function public.is_approved_admin()
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and approval_status = 'approved'
  );
$$;

-- Public read policies (no donor PII exposed)
create policy "Public can read active donation centers"
  on public.donation_centers for select using (is_active = true or public.is_approved_staff_or_admin());

create policy "Public can read non-sensitive system settings"
  on public.system_settings for select using (true);

create policy "Admins can update system settings"
  on public.system_settings for update using (public.is_approved_admin());

-- Profiles
create policy "Users can read own profile; staff/admin can read operational profiles"
  on public.profiles for select
  using (id = auth.uid() or public.is_approved_staff_or_admin());

create policy "Users can update own profile preferences"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "Admins can manage all profiles"
  on public.profiles for all using (public.is_approved_admin());

-- Appointments
create policy "Donors read own appointments; staff/admin read all"
  on public.appointments for select
  using (donor_id = auth.uid() or public.is_approved_staff_or_admin());

create policy "Donors create own appointments"
  on public.appointments for insert
  with check (donor_id = auth.uid() or public.is_approved_staff_or_admin());

create policy "Donors update own appointments; staff/admin update all"
  on public.appointments for update
  using (donor_id = auth.uid() or public.is_approved_staff_or_admin());

-- Eligibility checks
create policy "Donors read and insert own eligibility checks"
  on public.eligibility_checks for select
  using (donor_id = auth.uid() or public.is_approved_staff_or_admin());

create policy "Donors insert own eligibility checks"
  on public.eligibility_checks for insert
  with check (donor_id = auth.uid());

-- Inventory units (NEVER publicly readable at unit/donor level; staff & admin only)
create policy "Approved staff and admin manage inventory"
  on public.inventory_units for all
  using (public.is_approved_staff_or_admin());

-- Hospitals & Blood requests
create policy "Approved hospital users read own hospital; staff/admin read all"
  on public.hospitals for select
  using (
    public.is_approved_staff_or_admin()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.hospital_id = hospitals.id
    )
  );

create policy "Admins manage hospitals"
  on public.hospitals for all using (public.is_approved_admin());

create policy "Approved hospitals read own requests; staff/admin read all"
  on public.blood_requests for select
  using (
    public.is_approved_staff_or_admin()
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'hospital'
        and p.approval_status = 'approved'
        and p.hospital_id = blood_requests.hospital_id
    )
  );

create policy "Approved hospitals create requests for their facility"
  on public.blood_requests for insert
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
        and p.role = 'hospital'
        and p.approval_status = 'approved'
        and p.hospital_id = blood_requests.hospital_id
    )
  );

create policy "Approved staff/admin update blood requests"
  on public.blood_requests for update
  using (public.is_approved_staff_or_admin());

-- Request messages
create policy "Participants and staff read request messages"
  on public.request_messages for select
  using (
    public.is_approved_staff_or_admin()
    or exists (
      select 1 from public.blood_requests r
      join public.profiles p on p.id = auth.uid()
      where r.id = request_messages.request_id
        and p.hospital_id = r.hospital_id
        and p.approval_status = 'approved'
    )
  );

create policy "Participants and staff post request messages"
  on public.request_messages for insert
  with check (sender_id = auth.uid());

-- Notifications
create policy "Users read own notifications"
  on public.notifications for select
  using (recipient_user_id = auth.uid() or public.is_approved_staff_or_admin());

create policy "Users mark own notifications read"
  on public.notifications for update
  using (recipient_user_id = auth.uid());

-- Audit logs (Admin & approved staff read; inserts via server/service)
create policy "Approved staff/admin read audit logs"
  on public.audit_logs for select
  using (public.is_approved_staff_or_admin());

-- Aggregate public inventory view (safe, zero PII, zero exact unit locations)
create or replace view public.public_inventory_summary as
select
  blood_group,
  component,
  count(*)::int as available_units
from public.inventory_units
where status = 'available'
  and screening_status = 'cleared'
  and expiry_date >= current_date
group by blood_group, component;
