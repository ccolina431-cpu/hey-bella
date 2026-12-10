-- Heybella — 0001: núcleo (empresa, establecimientos, identidad, personal, clientas)

create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";

create or replace function trigger_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Empresa (una sola fila) y establecimientos
-- ---------------------------------------------------------------------------

create table company_settings (
  id boolean primary key default true,
  legal_name text not null,
  commercial_name text not null,
  tax_id text,
  address text,
  phone text,
  email text,
  default_timezone text not null default 'Europe/Madrid',
  default_locale text not null default 'es-ES',
  default_currency text not null default 'EUR',
  default_vat_rate numeric(5,2) not null default 21.00,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint company_settings_singleton check (id)
);

create table locations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  address text,
  phone text,
  email text,
  timezone text not null default 'Europe/Madrid',
  photos jsonb not null default '[]'::jsonb,
  booking_policy text,
  business_hours jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Roles y permisos (datos, no enum, para poder ajustarlos sin migración)
-- ---------------------------------------------------------------------------

create table roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table permissions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  description text
);

create table role_permissions (
  role_id uuid not null references roles(id) on delete cascade,
  permission_id uuid not null references permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

-- ---------------------------------------------------------------------------
-- Perfiles de usuario (personal con acceso al panel) y su acceso por local
-- ---------------------------------------------------------------------------

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role_id uuid not null references roles(id),
  full_name text not null,
  email text,
  phone text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table user_locations (
  user_id uuid not null references profiles(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  primary key (user_id, location_id)
);

-- ---------------------------------------------------------------------------
-- Equipo (trabajadoras/profesionales) — puede o no tener cuenta de acceso
-- ---------------------------------------------------------------------------

create table staff (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id) on delete set null,
  display_name text not null,
  photo_url text,
  phone text,
  email text,
  position text,
  specialties text[] not null default '{}',
  calendar_color text not null default '#64748b',
  hire_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table staff_locations (
  staff_id uuid not null references staff(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  primary key (staff_id, location_id)
);

create table staff_schedules (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null check (end_time > start_time),
  effective_from date not null default current_date,
  effective_to date,
  created_at timestamptz not null default now()
);

create table staff_absences (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff(id) on delete cascade,
  location_id uuid references locations(id) on delete cascade,
  type text not null check (type in ('vacation', 'sick_leave', 'break', 'other')),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  note text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Clientas (ficha centralizada, independiente de auth.users)
-- ---------------------------------------------------------------------------

create table customers (
  id uuid primary key default gen_random_uuid(),
  home_location_id uuid references locations(id),
  preferred_staff_id uuid references staff(id),
  first_name text not null,
  last_name text,
  phone text,
  email text,
  birth_date date,
  notes text,
  tags text[] not null default '{}',
  registered_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  merged_into_id uuid references customers(id)
);

create index customers_phone_idx on customers (phone) where deleted_at is null;
create index customers_email_idx on customers (email) where deleted_at is null;
create index customers_name_idx on customers using gin (to_tsvector('spanish', coalesce(first_name, '') || ' ' || coalesce(last_name, '')));

create table customer_consents (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  type text not null check (type in ('marketing', 'whatsapp', 'data_processing', 'photos', 'health_data')),
  granted boolean not null,
  granted_at timestamptz,
  revoked_at timestamptz,
  source text,
  policy_version text,
  created_at timestamptz not null default now()
);

create table customer_notes (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  author_staff_id uuid references staff(id),
  note text not null,
  is_sensitive boolean not null default false,
  created_at timestamptz not null default now()
);

create trigger set_updated_at_company before update on company_settings
  for each row execute function trigger_set_updated_at();
create trigger set_updated_at_locations before update on locations
  for each row execute function trigger_set_updated_at();
create trigger set_updated_at_profiles before update on profiles
  for each row execute function trigger_set_updated_at();
create trigger set_updated_at_staff before update on staff
  for each row execute function trigger_set_updated_at();
create trigger set_updated_at_customers before update on customers
  for each row execute function trigger_set_updated_at();
