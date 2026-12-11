-- Reseñas de clientas sobre citas ya realizadas (no un sistema de "demo":
-- una reseña siempre está ligada a una cita real). Se muestran en el
-- portal público de reservas, agregadas por establecimiento.

create table reviews (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references appointments(id) on delete cascade,
  location_id uuid not null references locations(id),
  customer_id uuid not null references customers(id),
  staff_id uuid references staff(id),
  rating smallint not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create index reviews_location_idx on reviews (location_id);

alter table reviews enable row level security;

create policy admin_full on reviews for all using (auth_is_admin()) with check (auth_is_admin());
create policy staff_read on reviews for select using (auth_role_key() is not null);

-- Lectura pública: solo reseñas de establecimientos activos (igual que
-- public_read en locations, 0013_public_booking_locations.sql). La
-- inserción pública pasa siempre por el service role (como en /api/reservas),
-- nunca por una política RLS de insert: así el servidor valida que la cita
-- sea real, ya haya pasado y no tenga reseña previa antes de escribir.
create policy public_read on reviews for select
  using (exists (select 1 from locations l where l.id = location_id and l.is_active));
