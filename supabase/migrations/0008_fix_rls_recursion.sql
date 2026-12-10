-- Heybella — 0008: corrige recursión infinita en RLS entre appointments y
-- appointment_services.
--
-- `appointments.staff_view_own_appointments` consultaba `appointment_services`
-- directamente (sin bypass de RLS), y `appointment_services.manage_appointment_services`
-- consultaba `appointments` directamente. Dos políticas que se referencian
-- mutuamente sin pasar por una función SECURITY DEFINER provocan "infinite
-- recursion detected in policy" (42P17) en cualquier consulta a cualquiera de
-- las dos tablas — y, transitivamente, en todo lo que las consulta
-- (`customers.staff_view_own_customers` incluida). Se resuelve envolviendo
-- cada comprobación cruzada en una función SECURITY DEFINER, igual que ya se
-- hace con `auth_has_location_access` sobre `user_locations`.

create or replace function auth_staff_works_on_appointment(appt_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from appointment_services aps
    where aps.appointment_id = appt_id and aps.staff_id = auth_staff_id()
  );
$$;

create or replace function auth_appointment_location_access(appt_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from appointments a
    where a.id = appt_id and auth_has_location_access(a.location_id)
  );
$$;

create or replace function auth_staff_has_customer_appointment(cust_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from appointment_services aps
    join appointments a on a.id = aps.appointment_id
    where a.customer_id = cust_id and aps.staff_id = auth_staff_id()
  );
$$;

drop policy if exists staff_view_own_appointments on appointments;
create policy staff_view_own_appointments on appointments for select
  using (
    auth_has_location_access(location_id)
    and auth_staff_works_on_appointment(id)
  );

drop policy if exists manage_appointment_services on appointment_services;
create policy manage_appointment_services on appointment_services for all
  using (
    auth_has_permission('appointments.manage')
    and auth_appointment_location_access(appointment_id)
  )
  with check (
    auth_has_permission('appointments.manage')
    and auth_appointment_location_access(appointment_id)
  );

drop policy if exists staff_view_own_customers on customers;
create policy staff_view_own_customers on customers for select
  using (
    auth_has_permission('customers.view')
    or auth_staff_has_customer_appointment(id)
  );
