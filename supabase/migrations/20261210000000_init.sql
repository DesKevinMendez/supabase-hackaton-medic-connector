-- CuidaRed: esquema inicial
-- Roles: patient (paciente/familia) | caregiver (médico/enfermero/cuidador)
-- Flujo: paciente publica care_request -> caregiver se postula (application)
--        -> paciente evalúa y acepta una (accept_application) -> request queda "matched".

create type public.user_role as enum ('patient', 'caregiver');
create type public.care_request_status as enum ('open', 'matched', 'closed', 'cancelled');
create type public.application_status as enum ('pending', 'accepted', 'rejected', 'withdrawn');
create type public.caregiver_profession as enum ('doctor', 'nurse', 'nursing_assistant', 'caregiver', 'physiotherapist');

-- ───────────── profiles ─────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null,
  full_name text not null default '',
  phone text,
  city text,
  avatar_url text,
  -- solo caregivers
  profession public.caregiver_profession,
  license_number text,
  years_experience int check (years_experience >= 0),
  hourly_rate numeric(10, 2) check (hourly_rate >= 0),
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────── care_requests ─────────────
create table public.care_requests (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  patient_name text not null,          -- a quién se cuida (puede ser un familiar)
  patient_age int check (patient_age between 0 and 130),
  condition text not null,             -- tipo de enfermedad / diagnóstico
  needs text not null,                 -- qué necesita (medicación, curaciones, movilidad…)
  required_profession public.caregiver_profession,
  days_of_week smallint[] not null default '{}', -- 0=domingo … 6=sábado
  start_time time not null,
  end_time time not null,
  start_date date not null,
  end_date date,
  city text not null,
  address text,
  budget_per_hour numeric(10, 2) check (budget_per_hour >= 0),
  status public.care_request_status not null default 'open',
  assigned_caregiver_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index care_requests_patient_idx on public.care_requests (patient_id);
create index care_requests_status_idx on public.care_requests (status);

-- ───────────── applications ─────────────
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.care_requests (id) on delete cascade,
  caregiver_id uuid not null references public.profiles (id) on delete cascade,
  message text,
  proposed_rate numeric(10, 2) check (proposed_rate >= 0),
  status public.application_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (request_id, caregiver_id)
);
create index applications_request_idx on public.applications (request_id);
create index applications_caregiver_idx on public.applications (caregiver_id);

-- ───────────── helpers ─────────────
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger care_requests_updated_at before update on public.care_requests for each row execute function public.set_updated_at();
create trigger applications_updated_at before update on public.applications for each row execute function public.set_updated_at();

create or replace function public.current_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

-- helpers para RLS sin recursión entre care_requests <-> applications
create or replace function public.owns_request(p_request_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.care_requests where id = p_request_id and patient_id = auth.uid())
$$;

create or replace function public.applied_to(p_request_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.applications where request_id = p_request_id and caregiver_id = auth.uid())
$$;

create or replace function public.request_is_open(p_request_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.care_requests where id = p_request_id and status = 'open')
$$;

-- perfil automático al registrarse (role y full_name vienen de user_metadata)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'role', ''), 'patient')::public.user_role,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- el paciente acepta una postulación: se acepta esa, se rechazan las demás y la solicitud queda asignada
create or replace function public.accept_application(p_application_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_app public.applications; v_req public.care_requests;
begin
  select * into v_app from public.applications where id = p_application_id;
  if not found then raise exception 'Postulación no encontrada'; end if;
  select * into v_req from public.care_requests where id = v_app.request_id;
  if v_req.patient_id <> auth.uid() then raise exception 'No autorizado'; end if;
  if v_req.status <> 'open' then raise exception 'La solicitud ya no está abierta'; end if;
  if v_app.status <> 'pending' then raise exception 'La postulación no está pendiente'; end if;

  update public.applications set status = 'accepted' where id = v_app.id;
  update public.applications set status = 'rejected' where request_id = v_req.id and id <> v_app.id and status = 'pending';
  update public.care_requests set status = 'matched', assigned_caregiver_id = v_app.caregiver_id where id = v_req.id;
end $$;

-- ───────────── RLS ─────────────
alter table public.profiles enable row level security;
alter table public.care_requests enable row level security;
alter table public.applications enable row level security;

-- profiles: cualquier usuario autenticado puede ver perfiles; cada uno edita el suyo (sin cambiar su rol)
create policy "profiles_select" on public.profiles for select to authenticated using (true);
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and role = public.current_role());

-- care_requests
create policy "requests_patient_all" on public.care_requests for all to authenticated
  using (patient_id = auth.uid())
  with check (patient_id = auth.uid() and public.current_role() = 'patient');
create policy "requests_caregiver_select" on public.care_requests for select to authenticated
  using (
    public.current_role() = 'caregiver'
    and (status = 'open' or assigned_caregiver_id = auth.uid() or public.applied_to(id))
  );

-- applications
create policy "applications_caregiver_select" on public.applications for select to authenticated
  using (caregiver_id = auth.uid());
create policy "applications_caregiver_insert" on public.applications for insert to authenticated
  with check (
    caregiver_id = auth.uid() and status = 'pending' and public.current_role() = 'caregiver'
    and public.request_is_open(request_id)
  );
create policy "applications_caregiver_withdraw" on public.applications for update to authenticated
  using (caregiver_id = auth.uid() and status = 'pending')
  with check (caregiver_id = auth.uid() and status in ('pending', 'withdrawn'));
create policy "applications_patient_select" on public.applications for select to authenticated
  using (public.owns_request(request_id));
create policy "applications_patient_reject" on public.applications for update to authenticated
  using (public.owns_request(request_id))
  with check (status in ('pending', 'rejected'));

grant execute on function public.accept_application(uuid) to authenticated;

-- Realtime: el paciente ve llegar postulaciones en vivo
alter publication supabase_realtime add table public.applications;
alter publication supabase_realtime add table public.care_requests;
