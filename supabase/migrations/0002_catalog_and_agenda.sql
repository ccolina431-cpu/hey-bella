-- Heybella — 0002: catálogo de servicios, recursos y agenda de citas

-- ---------------------------------------------------------------------------
-- Catálogo de servicios
-- ---------------------------------------------------------------------------

create table service_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  display_order int not null default 0,
  created_at timestamptz not null default now()
);

create table services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references service_categories(id),
  name text not null,
  description text,
  photo_url text,
  duration_minutes int not null check (duration_minutes > 0),
  prep_minutes int not null default 0 check (prep_minutes >= 0),
  cleanup_minutes int not null default 0 check (cleanup_minutes >= 0),
  commission_type text check (commission_type in ('percentage', 'fixed')),
  commission_value numeric(10,2),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table location_services (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references services(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  price numeric(10,2) not null check (price >= 0),
  vat_rate numeric(5,2) not null default 21.00,
  is_active boolean not null default true,
  unique (service_id, location_id)
);

create table resources (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id) on delete cascade,
  name text not null,
  type text not null default 'room',
  is_active boolean not null default true
);

create table service_resources (
  service_id uuid not null references services(id) on delete cascade,
  resource_id uuid not null references resources(id) on delete cascade,
  primary key (service_id, resource_id)
);

create table staff_services (
  staff_id uuid not null references staff(id) on delete cascade,
  service_id uuid not null references services(id) on delete cascade,
  primary key (staff_id, service_id)
);

-- ---------------------------------------------------------------------------
-- Agenda de citas
-- ---------------------------------------------------------------------------

create table appointments (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id),
  customer_id uuid not null references customers(id),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'partial', 'paid')),
  source text not null default 'admin' check (source in ('admin', 'online', 'phone')),
  notes text,
  created_by uuid references profiles(id),
  cancelled_at timestamptz,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table appointment_services (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references appointments(id) on delete cascade,
  service_id uuid not null references services(id),
  staff_id uuid not null references staff(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  price numeric(10,2) not null,
  vat_rate numeric(5,2) not null default 21.00,
  duration_minutes int not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  -- Impide que la misma trabajadora tenga dos franjas solapadas, a nivel de
  -- motor de base de datos: la última línea de defensa contra dobles
  -- reservas simultáneas, independiente de cualquier chequeo en la app.
  constraint no_overlapping_staff_bookings
    exclude using gist (
      staff_id with =,
      tstzrange(starts_at, ends_at) with &&
    ) where (status <> 'cancelled')
);

create index appointment_services_appointment_idx on appointment_services (appointment_id);
create index appointment_services_staff_time_idx on appointment_services (staff_id, starts_at);

create table appointment_allocations (
  id uuid primary key default gen_random_uuid(),
  appointment_service_id uuid not null references appointment_services(id) on delete cascade,
  resource_id uuid not null references resources(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  constraint no_overlapping_resource_bookings
    exclude using gist (
      resource_id with =,
      tstzrange(starts_at, ends_at) with &&
    )
);

create table appointment_history (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references appointments(id) on delete cascade,
  changed_by uuid references profiles(id),
  change_type text not null,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create table waiting_list (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id),
  customer_id uuid not null references customers(id),
  service_id uuid not null references services(id),
  preferred_staff_id uuid references staff(id),
  preferred_date date,
  preferred_time_range tstzrange,
  status text not null default 'waiting' check (status in ('waiting', 'notified', 'converted', 'expired')),
  created_at timestamptz not null default now()
);

create trigger set_updated_at_services before update on services
  for each row execute function trigger_set_updated_at();
create trigger set_updated_at_appointments before update on appointments
  for each row execute function trigger_set_updated_at();
