-- Copyright (c) 2026 Yash Lohade. All rights reserved.
-- Unauthorized copying or distribution is strictly prohibited.

-- ============================================================
-- PT-Clinic: Multi-Specialty Physiotherapy Platform
-- Initial Schema Migration
-- ============================================================

-- ===================== TABLES =====================

-- 1. Profiles
create table public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  full_name   text,
  phone       text,
  dob         date,
  gender      text,
  role        text not null default 'patient'
                check (role in ('patient', 'doctor', 'admin')),
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 2. Departments
create table public.departments (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique,
  description   text,
  icon_url      text,
  is_active     boolean not null default true,
  display_order integer not null default 0,
  created_at    timestamptz not null default now()
);

-- 3. Doctors
create table public.doctors (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null unique references public.profiles(id) on delete cascade,
  department_id     uuid not null references public.departments(id) on delete restrict,
  title             text,
  specialization    text,
  bio               text,
  experience_years  integer,
  consultation_fee  numeric,
  follow_up_fee     numeric,
  is_active         boolean not null default true,
  rating            numeric not null default 0,
  total_ratings     integer not null default 0,
  created_at        timestamptz not null default now()
);

-- 4. Doctor Availability
create table public.doctor_availability (
  id                    uuid primary key default gen_random_uuid(),
  doctor_id             uuid not null references public.doctors(id) on delete cascade,
  day_of_week           integer not null check (day_of_week between 0 and 6),
  start_time            time not null,
  end_time              time not null,
  slot_duration_minutes integer not null default 30,
  is_active             boolean not null default true
);

-- 5. Blocked Dates
create table public.blocked_dates (
  id        uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.doctors(id) on delete cascade,
  date      date not null,
  reason    text
);

-- 6. Appointments
create table public.appointments (
  id                  uuid primary key default gen_random_uuid(),
  patient_id          uuid not null references public.profiles(id) on delete cascade,
  doctor_id           uuid not null references public.doctors(id) on delete restrict,
  department_id       uuid not null references public.departments(id) on delete restrict,
  appointment_date    date not null,
  start_time          time not null,
  end_time            time not null,
  type                text not null check (type in ('in_person', 'telehealth')),
  status              text not null default 'pending'
                        check (status in ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')),
  fees                numeric,
  payment_status      text not null default 'pending',
  cancellation_reason text,
  notes               text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- 7. Medical Records
create table public.medical_records (
  id              uuid primary key default gen_random_uuid(),
  patient_id      uuid not null references public.profiles(id) on delete cascade,
  doctor_id       uuid not null references public.doctors(id) on delete restrict,
  appointment_id  uuid not null references public.appointments(id) on delete cascade,
  diagnosis       text,
  treatment_plan  text,
  notes           text,
  attachments     jsonb not null default '[]'::jsonb,
  created_at      timestamptz not null default now()
);

-- 8. Prescriptions
create table public.prescriptions (
  id              uuid primary key default gen_random_uuid(),
  appointment_id  uuid not null references public.appointments(id) on delete cascade,
  doctor_id       uuid not null references public.doctors(id) on delete restrict,
  patient_id      uuid not null references public.profiles(id) on delete cascade,
  medications     jsonb,
  notes           text,
  is_released     boolean not null default false,
  released_at     timestamptz,
  created_at      timestamptz not null default now()
);

-- 9. Bundle Packages
create table public.bundle_packages (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  description   text,
  session_count integer not null,
  price         numeric not null,
  discount_pct  numeric not null default 0,
  department_id uuid references public.departments(id) on delete set null,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

-- 10. Patient Bundles
create table public.patient_bundles (
  id                  uuid primary key default gen_random_uuid(),
  patient_id          uuid not null references public.profiles(id) on delete cascade,
  bundle_id           uuid not null references public.bundle_packages(id) on delete restrict,
  sessions_remaining  integer not null,
  purchased_at        timestamptz not null default now(),
  expires_at          timestamptz
);

-- 11. Telehealth Sessions
create table public.telehealth_sessions (
  id              uuid primary key default gen_random_uuid(),
  appointment_id  uuid not null references public.appointments(id) on delete cascade,
  room_id         text not null unique,
  started_at      timestamptz,
  ended_at        timestamptz,
  session_notes   text
);

-- 12. Notifications
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  title       text not null,
  message     text not null,
  type        text,
  is_read     boolean not null default false,
  link        text,
  created_at  timestamptz not null default now()
);


-- ===================== INDEXES =====================

create index idx_appointments_patient_id      on public.appointments(patient_id);
create index idx_appointments_doctor_id        on public.appointments(doctor_id);
create index idx_appointments_date             on public.appointments(appointment_date);
create index idx_appointments_status           on public.appointments(status);

create index idx_doctors_department_id         on public.doctors(department_id);
create index idx_doctors_user_id               on public.doctors(user_id);

create index idx_notifications_user_id         on public.notifications(user_id);
create index idx_notifications_is_read         on public.notifications(is_read);


-- ===================== FUNCTIONS =====================

-- Get available slots for a doctor on a given date
create or replace function public.get_available_slots(
  p_doctor_id uuid,
  p_date      date
)
returns table (slot_start time, slot_end time)
language plpgsql
security definer
as $$
declare
  v_day_of_week integer;
  v_avail       record;
  v_slot_start  time;
  v_slot_end    time;
begin
  -- Determine the day-of-week (0 = Sunday, 6 = Saturday)
  v_day_of_week := extract(dow from p_date)::integer;

  -- Check if the date is blocked for this doctor
  if exists (
    select 1 from public.blocked_dates bd
    where bd.doctor_id = p_doctor_id and bd.date = p_date
  ) then
    return; -- no slots available on a blocked date
  end if;

  -- Iterate over every active availability window for the given day
  for v_avail in
    select da.start_time, da.end_time, da.slot_duration_minutes
    from public.doctor_availability da
    where da.doctor_id = p_doctor_id
      and da.day_of_week = v_day_of_week
      and da.is_active = true
    order by da.start_time
  loop
    v_slot_start := v_avail.start_time;

    while v_slot_start + (v_avail.slot_duration_minutes || ' minutes')::interval <= v_avail.end_time loop
      v_slot_end := v_slot_start + (v_avail.slot_duration_minutes || ' minutes')::interval;

      -- Only return the slot if no overlapping appointment exists
      if not exists (
        select 1 from public.appointments a
        where a.doctor_id = p_doctor_id
          and a.appointment_date = p_date
          and a.status not in ('cancelled')
          and a.start_time < v_slot_end
          and a.end_time   > v_slot_start
      ) then
        slot_start := v_slot_start;
        slot_end   := v_slot_end;
        return next;
      end if;

      v_slot_start := v_slot_end;
    end loop;
  end loop;

  return;
end;
$$;


-- Trigger function: create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'patient'
  );
  return new;
end;
$$;

-- Attach the trigger to auth.users
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();


-- ===================== ROW LEVEL SECURITY =====================

alter table public.profiles           enable row level security;
alter table public.departments         enable row level security;
alter table public.doctors             enable row level security;
alter table public.doctor_availability enable row level security;
alter table public.blocked_dates       enable row level security;
alter table public.appointments        enable row level security;
alter table public.medical_records     enable row level security;
alter table public.prescriptions       enable row level security;
alter table public.bundle_packages     enable row level security;
alter table public.patient_bundles     enable row level security;
alter table public.telehealth_sessions enable row level security;
alter table public.notifications       enable row level security;


-- ===================== RLS POLICIES =====================

-- Helper: get the current user's role from profiles
-- (used in policy expressions via a subselect)

-- -------------------- profiles --------------------

-- Patients read their own profile
create policy "Patients can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Patients update their own profile
create policy "Patients can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Doctors can read profiles of their patients
create policy "Doctors can read patient profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.doctors d
      join public.appointments a on a.doctor_id = d.id
      where d.user_id = auth.uid()
        and a.patient_id = profiles.id
    )
  );

-- Admins have full access to profiles
create policy "Admins full access on profiles"
  on public.profiles for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- departments --------------------

-- Everyone can read departments (public data)
create policy "Public read departments"
  on public.departments for select
  using (true);

-- Admins can manage departments
create policy "Admins full access on departments"
  on public.departments for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- doctors --------------------

-- Everyone can read active doctors (public listing)
create policy "Public read active doctors"
  on public.doctors for select
  using (is_active = true);

-- Admins can manage doctors
create policy "Admins full access on doctors"
  on public.doctors for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- doctor_availability --------------------

-- Everyone can read availability (needed for booking)
create policy "Public read doctor_availability"
  on public.doctor_availability for select
  using (true);

-- Doctors can manage their own availability
create policy "Doctors manage own availability"
  on public.doctor_availability for all
  using (
    exists (
      select 1 from public.doctors d
      where d.id = doctor_availability.doctor_id
        and d.user_id = auth.uid()
    )
  );

-- Admins full access
create policy "Admins full access on doctor_availability"
  on public.doctor_availability for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- blocked_dates --------------------

-- Public read (needed to show unavailable dates in calendar)
create policy "Public read blocked_dates"
  on public.blocked_dates for select
  using (true);

-- Doctors manage their own blocked dates
create policy "Doctors manage own blocked_dates"
  on public.blocked_dates for all
  using (
    exists (
      select 1 from public.doctors d
      where d.id = blocked_dates.doctor_id
        and d.user_id = auth.uid()
    )
  );

-- Admins full access
create policy "Admins full access on blocked_dates"
  on public.blocked_dates for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- appointments --------------------

-- Patients can read their own appointments
create policy "Patients read own appointments"
  on public.appointments for select
  using (auth.uid() = patient_id);

-- Patients can create appointments
create policy "Patients create appointments"
  on public.appointments for insert
  with check (auth.uid() = patient_id);

-- Doctors can read appointments assigned to them
create policy "Doctors read own appointments"
  on public.appointments for select
  using (
    exists (
      select 1 from public.doctors d
      where d.id = appointments.doctor_id
        and d.user_id = auth.uid()
    )
  );

-- Doctors can update appointments assigned to them (status changes, notes)
create policy "Doctors update own appointments"
  on public.appointments for update
  using (
    exists (
      select 1 from public.doctors d
      where d.id = appointments.doctor_id
        and d.user_id = auth.uid()
    )
  );

-- Admins full access
create policy "Admins full access on appointments"
  on public.appointments for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- medical_records --------------------

-- Patients can read their own medical records
create policy "Patients read own medical_records"
  on public.medical_records for select
  using (auth.uid() = patient_id);

-- Doctors can create medical records for their appointments
create policy "Doctors create medical_records"
  on public.medical_records for insert
  with check (
    exists (
      select 1 from public.doctors d
      join public.appointments a on a.doctor_id = d.id
      where d.user_id = auth.uid()
        and a.id = medical_records.appointment_id
    )
  );

-- Doctors can read medical records they authored
create policy "Doctors read own medical_records"
  on public.medical_records for select
  using (
    exists (
      select 1 from public.doctors d
      where d.id = medical_records.doctor_id
        and d.user_id = auth.uid()
    )
  );

-- Admins full access
create policy "Admins full access on medical_records"
  on public.medical_records for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- prescriptions --------------------

-- Patients can read their own prescriptions
create policy "Patients read own prescriptions"
  on public.prescriptions for select
  using (auth.uid() = patient_id);

-- Doctors can create prescriptions for their appointments
create policy "Doctors create prescriptions"
  on public.prescriptions for insert
  with check (
    exists (
      select 1 from public.doctors d
      join public.appointments a on a.doctor_id = d.id
      where d.user_id = auth.uid()
        and a.id = prescriptions.appointment_id
    )
  );

-- Doctors can read/update prescriptions they authored
create policy "Doctors read own prescriptions"
  on public.prescriptions for select
  using (
    exists (
      select 1 from public.doctors d
      where d.id = prescriptions.doctor_id
        and d.user_id = auth.uid()
    )
  );

create policy "Doctors update own prescriptions"
  on public.prescriptions for update
  using (
    exists (
      select 1 from public.doctors d
      where d.id = prescriptions.doctor_id
        and d.user_id = auth.uid()
    )
  );

-- Admins full access
create policy "Admins full access on prescriptions"
  on public.prescriptions for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- bundle_packages --------------------

-- Everyone can read active bundles (public pricing page)
create policy "Public read active bundle_packages"
  on public.bundle_packages for select
  using (is_active = true);

-- Admins can manage bundles
create policy "Admins full access on bundle_packages"
  on public.bundle_packages for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- patient_bundles --------------------

-- Patients can read their own bundles
create policy "Patients read own patient_bundles"
  on public.patient_bundles for select
  using (auth.uid() = patient_id);

-- Admins full access
create policy "Admins full access on patient_bundles"
  on public.patient_bundles for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- telehealth_sessions --------------------

-- Patients can read telehealth sessions for their appointments
create policy "Patients read own telehealth_sessions"
  on public.telehealth_sessions for select
  using (
    exists (
      select 1 from public.appointments a
      where a.id = telehealth_sessions.appointment_id
        and a.patient_id = auth.uid()
    )
  );

-- Doctors can read/manage telehealth sessions for their appointments
create policy "Doctors manage own telehealth_sessions"
  on public.telehealth_sessions for all
  using (
    exists (
      select 1 from public.appointments a
      join public.doctors d on d.id = a.doctor_id
      where a.id = telehealth_sessions.appointment_id
        and d.user_id = auth.uid()
    )
  );

-- Admins full access
create policy "Admins full access on telehealth_sessions"
  on public.telehealth_sessions for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- -------------------- notifications --------------------

-- Users can read their own notifications
create policy "Users read own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
create policy "Users update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id);

-- Admins full access
create policy "Admins full access on notifications"
  on public.notifications for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );
