-- Heybella — 0005: funciones de autorización + Row Level Security
--
-- El frontend oculta opciones de menú por comodidad de uso; estas políticas
-- son la barrera de permisos real. Una llamada directa a la API con un
-- usuario sin acceso debe fallar exactamente igual que a través de la UI.

-- ---------------------------------------------------------------------------
-- Funciones helper (SECURITY DEFINER, search_path fijo)
-- ---------------------------------------------------------------------------

create or replace function auth_profile_id()
returns uuid
language sql stable
as $$
  select auth.uid();
$$;

create or replace function auth_role_key()
returns text
language sql stable security definer set search_path = public
as $$
  select r.key
  from profiles p
  join roles r on r.id = p.role_id
  where p.id = auth.uid() and p.is_active;
$$;

create or replace function auth_is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select auth_role_key() = 'admin_general';
$$;

create or replace function auth_staff_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select s.id from staff s where s.profile_id = auth.uid();
$$;

create or replace function auth_has_location_access(loc_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select auth_is_admin() or exists (
    select 1 from user_locations ul
    where ul.user_id = auth.uid() and ul.location_id = loc_id
  );
$$;

create or replace function auth_has_permission(perm_key text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select auth_is_admin() or exists (
    select 1
    from profiles p
    join role_permissions rp on rp.role_id = p.role_id
    join permissions perm on perm.id = rp.permission_id
    where p.id = auth.uid() and perm.key = perm_key and p.is_active
  );
$$;

-- ---------------------------------------------------------------------------
-- Identidad y configuración global
-- ---------------------------------------------------------------------------

alter table company_settings enable row level security;
create policy admin_full on company_settings for all using (auth_is_admin()) with check (auth_is_admin());
create policy staff_read on company_settings for select using (auth_role_key() is not null);

alter table locations enable row level security;
create policy admin_full on locations for all using (auth_is_admin()) with check (auth_is_admin());
create policy location_scoped_read on locations for select using (auth_has_location_access(id));

alter table roles enable row level security;
create policy admin_full on roles for all using (auth_is_admin()) with check (auth_is_admin());
create policy staff_read on roles for select using (auth_role_key() is not null);

alter table permissions enable row level security;
create policy admin_full on permissions for all using (auth_is_admin()) with check (auth_is_admin());
create policy staff_read on permissions for select using (auth_role_key() is not null);

alter table role_permissions enable row level security;
create policy admin_full on role_permissions for all using (auth_is_admin()) with check (auth_is_admin());
create policy staff_read on role_permissions for select using (auth_role_key() is not null);

alter table profiles enable row level security;
create policy admin_full on profiles for all using (auth_is_admin()) with check (auth_is_admin());
create policy self_read on profiles for select using (id = auth.uid() or auth_role_key() is not null);
create policy self_update_basic on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

alter table user_locations enable row level security;
create policy admin_full on user_locations for all using (auth_is_admin()) with check (auth_is_admin());
create policy self_read on user_locations for select using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Equipo
-- ---------------------------------------------------------------------------

alter table staff enable row level security;
create policy admin_full on staff for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_staff on staff for all
  using (auth_has_permission('staff.manage'))
  with check (auth_has_permission('staff.manage'));
create policy staff_read on staff for select using (auth_role_key() is not null);

alter table staff_locations enable row level security;
create policy admin_full on staff_locations for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_staff_locations on staff_locations for all
  using (auth_has_permission('staff.manage') and auth_has_location_access(location_id))
  with check (auth_has_permission('staff.manage') and auth_has_location_access(location_id));
create policy staff_read on staff_locations for select using (auth_role_key() is not null);

alter table staff_schedules enable row level security;
create policy admin_full on staff_schedules for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_schedules on staff_schedules for all
  using (auth_has_permission('staff.manage') and auth_has_location_access(location_id))
  with check (auth_has_permission('staff.manage') and auth_has_location_access(location_id));
create policy own_schedule_read on staff_schedules for select
  using (staff_id = auth_staff_id() or auth_has_location_access(location_id));

alter table staff_absences enable row level security;
create policy admin_full on staff_absences for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_absences on staff_absences for all
  using (auth_has_permission('staff.manage'))
  with check (auth_has_permission('staff.manage'));
create policy own_absences on staff_absences for all
  using (staff_id = auth_staff_id())
  with check (staff_id = auth_staff_id());

alter table staff_services enable row level security;
create policy admin_full on staff_services for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_staff_services on staff_services for all
  using (auth_has_permission('services.manage'))
  with check (auth_has_permission('services.manage'));
create policy staff_read on staff_services for select using (auth_role_key() is not null);

-- ---------------------------------------------------------------------------
-- Clientas
-- ---------------------------------------------------------------------------

alter table customers enable row level security;
create policy admin_full on customers for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_customers on customers for all
  using (auth_has_permission('customers.manage'))
  with check (auth_has_permission('customers.manage'));
create policy staff_view_own_customers on customers for select
  using (
    auth_has_permission('customers.view')
    or exists (
      select 1 from appointment_services aps
      join appointments a on a.id = aps.appointment_id
      where a.customer_id = customers.id and aps.staff_id = auth_staff_id()
    )
  );

alter table customer_consents enable row level security;
create policy admin_full on customer_consents for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_consents on customer_consents for all
  using (auth_has_permission('customers.manage'))
  with check (auth_has_permission('customers.manage'));
create policy view_consents on customer_consents for select using (auth_has_permission('customers.view'));

alter table customer_notes enable row level security;
create policy admin_full on customer_notes for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_notes on customer_notes for all
  using (auth_has_permission('customers.manage') or author_staff_id = auth_staff_id())
  with check (auth_has_permission('customers.manage') or author_staff_id = auth_staff_id());
create policy view_notes on customer_notes for select
  using (auth_has_permission('customers.view') and not (is_sensitive and not auth_has_permission('customers.view_sensitive')));

-- ---------------------------------------------------------------------------
-- Catálogo de servicios y recursos (lectura abierta a todo el personal)
-- ---------------------------------------------------------------------------

alter table service_categories enable row level security;
create policy admin_full on service_categories for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_catalog on service_categories for all
  using (auth_has_permission('services.manage'))
  with check (auth_has_permission('services.manage'));
create policy staff_read on service_categories for select using (auth_role_key() is not null);
create policy public_read on service_categories for select using (true);

alter table services enable row level security;
create policy admin_full on services for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_services on services for all
  using (auth_has_permission('services.manage'))
  with check (auth_has_permission('services.manage'));
create policy public_read on services for select using (is_active);

alter table location_services enable row level security;
create policy admin_full on location_services for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_location_services on location_services for all
  using (auth_has_permission('services.manage'))
  with check (auth_has_permission('services.manage'));
create policy public_read on location_services for select using (is_active);

alter table resources enable row level security;
create policy admin_full on resources for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_resources on resources for all
  using (auth_has_permission('services.manage') and auth_has_location_access(location_id))
  with check (auth_has_permission('services.manage') and auth_has_location_access(location_id));
create policy staff_read on resources for select using (auth_has_location_access(location_id));

alter table service_resources enable row level security;
create policy admin_full on service_resources for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_service_resources on service_resources for all
  using (auth_has_permission('services.manage'))
  with check (auth_has_permission('services.manage'));
create policy staff_read on service_resources for select using (auth_role_key() is not null);

-- ---------------------------------------------------------------------------
-- Agenda de citas
-- ---------------------------------------------------------------------------

alter table appointments enable row level security;
create policy admin_full on appointments for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_appointments on appointments for all
  using (auth_has_permission('appointments.manage') and auth_has_location_access(location_id))
  with check (auth_has_permission('appointments.manage') and auth_has_location_access(location_id));
create policy staff_view_own_appointments on appointments for select
  using (
    auth_has_location_access(location_id)
    and exists (
      select 1 from appointment_services aps
      where aps.appointment_id = appointments.id and aps.staff_id = auth_staff_id()
    )
  );

alter table appointment_services enable row level security;
create policy admin_full on appointment_services for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_appointment_services on appointment_services for all
  using (
    auth_has_permission('appointments.manage')
    and exists (select 1 from appointments a where a.id = appointment_id and auth_has_location_access(a.location_id))
  )
  with check (
    auth_has_permission('appointments.manage')
    and exists (select 1 from appointments a where a.id = appointment_id and auth_has_location_access(a.location_id))
  );
create policy staff_own on appointment_services for select using (staff_id = auth_staff_id());
create policy staff_update_own_status on appointment_services for update
  using (staff_id = auth_staff_id())
  with check (staff_id = auth_staff_id());

alter table appointment_allocations enable row level security;
create policy admin_full on appointment_allocations for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_allocations on appointment_allocations for all
  using (auth_has_permission('appointments.manage'))
  with check (auth_has_permission('appointments.manage'));

alter table appointment_history enable row level security;
create policy admin_full on appointment_history for all using (auth_is_admin()) with check (auth_is_admin());
create policy view_history on appointment_history for select using (auth_has_permission('appointments.manage'));
create policy insert_history on appointment_history for insert with check (auth_role_key() is not null);

alter table waiting_list enable row level security;
create policy admin_full on waiting_list for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_waiting_list on waiting_list for all
  using (auth_has_permission('appointments.manage') and auth_has_location_access(location_id))
  with check (auth_has_permission('appointments.manage') and auth_has_location_access(location_id));

-- ---------------------------------------------------------------------------
-- Inventario
-- ---------------------------------------------------------------------------

alter table suppliers enable row level security;
create policy admin_full on suppliers for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_suppliers on suppliers for all
  using (auth_has_permission('inventory.manage'))
  with check (auth_has_permission('inventory.manage'));

alter table products enable row level security;
create policy admin_full on products for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_products on products for all
  using (auth_has_permission('inventory.manage'))
  with check (auth_has_permission('inventory.manage'));
create policy staff_read on products for select using (auth_role_key() is not null);

alter table service_products enable row level security;
create policy admin_full on service_products for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_service_products on service_products for all
  using (auth_has_permission('services.manage') or auth_has_permission('inventory.manage'))
  with check (auth_has_permission('services.manage') or auth_has_permission('inventory.manage'));

alter table inventory enable row level security;
create policy admin_full on inventory for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_inventory on inventory for all
  using (auth_has_permission('inventory.manage') and auth_has_location_access(location_id))
  with check (auth_has_permission('inventory.manage') and auth_has_location_access(location_id));

alter table inventory_movements enable row level security;
create policy admin_full on inventory_movements for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_movements on inventory_movements for all
  using (auth_has_permission('inventory.manage') and auth_has_location_access(location_id))
  with check (auth_has_permission('inventory.manage') and auth_has_location_access(location_id));

alter table stock_transfers enable row level security;
create policy admin_full on stock_transfers for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_transfers on stock_transfers for all
  using (auth_has_permission('inventory.manage') and (auth_has_location_access(from_location_id) or auth_has_location_access(to_location_id)))
  with check (auth_has_permission('inventory.manage') and (auth_has_location_access(from_location_id) or auth_has_location_access(to_location_id)));

-- ---------------------------------------------------------------------------
-- Ventas, caja y gastos
-- ---------------------------------------------------------------------------

alter table sales enable row level security;
create policy admin_full on sales for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_sales on sales for all
  using (auth_has_permission('sales.manage') and auth_has_location_access(location_id))
  with check (auth_has_permission('sales.manage') and auth_has_location_access(location_id));

alter table sale_items enable row level security;
create policy admin_full on sale_items for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_sale_items on sale_items for all
  using (
    exists (select 1 from sales s where s.id = sale_id and auth_has_permission('sales.manage') and auth_has_location_access(s.location_id))
  )
  with check (
    exists (select 1 from sales s where s.id = sale_id and auth_has_permission('sales.manage') and auth_has_location_access(s.location_id))
  );
create policy staff_view_own_commission_items on sale_items for select using (commission_staff_id = auth_staff_id());

alter table payments enable row level security;
create policy admin_full on payments for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_payments on payments for all
  using (
    exists (select 1 from sales s where s.id = sale_id and auth_has_permission('sales.manage') and auth_has_location_access(s.location_id))
  )
  with check (
    exists (select 1 from sales s where s.id = sale_id and auth_has_permission('sales.manage') and auth_has_location_access(s.location_id))
  );

alter table refunds enable row level security;
create policy admin_full on refunds for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_refunds on refunds for all
  using (auth_has_permission('sales.manage'))
  with check (auth_has_permission('sales.manage'));

alter table cash_registers enable row level security;
create policy admin_full on cash_registers for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_registers on cash_registers for all
  using (auth_has_permission('cash.manage') and auth_has_location_access(location_id))
  with check (auth_has_permission('cash.manage') and auth_has_location_access(location_id));

alter table cash_sessions enable row level security;
create policy admin_full on cash_sessions for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_cash_sessions on cash_sessions for all
  using (
    auth_has_permission('cash.manage')
    and exists (select 1 from cash_registers cr where cr.id = cash_register_id and auth_has_location_access(cr.location_id))
  )
  with check (
    auth_has_permission('cash.manage')
    and exists (select 1 from cash_registers cr where cr.id = cash_register_id and auth_has_location_access(cr.location_id))
  );

alter table cash_movements enable row level security;
create policy admin_full on cash_movements for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_cash_movements on cash_movements for all
  using (
    (auth_has_permission('cash.manage') or auth_has_permission('sales.manage'))
    and exists (
      select 1 from cash_sessions cs
      join cash_registers cr on cr.id = cs.cash_register_id
      where cs.id = cash_session_id and auth_has_location_access(cr.location_id)
    )
  )
  with check (
    (auth_has_permission('cash.manage') or auth_has_permission('sales.manage'))
    and exists (
      select 1 from cash_sessions cs
      join cash_registers cr on cr.id = cs.cash_register_id
      where cs.id = cash_session_id and auth_has_location_access(cr.location_id)
    )
  );

alter table expenses enable row level security;
create policy admin_full on expenses for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_expenses on expenses for all
  using (auth_has_permission('expenses.manage') and auth_has_location_access(location_id))
  with check (auth_has_permission('expenses.manage') and auth_has_location_access(location_id));

-- ---------------------------------------------------------------------------
-- Comisiones
-- ---------------------------------------------------------------------------

alter table commission_rules enable row level security;
create policy admin_full on commission_rules for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_commission_rules on commission_rules for all
  using (auth_has_permission('commissions.manage'))
  with check (auth_has_permission('commissions.manage'));

alter table commissions enable row level security;
create policy admin_full on commissions for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_commissions on commissions for all
  using (auth_has_permission('commissions.manage'))
  with check (auth_has_permission('commissions.manage'));
create policy own_commissions on commissions for select using (staff_id = auth_staff_id());

-- ---------------------------------------------------------------------------
-- Bonos y promociones
-- ---------------------------------------------------------------------------

alter table packages enable row level security;
create policy admin_full on packages for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_packages on packages for all
  using (auth_has_permission('services.manage'))
  with check (auth_has_permission('services.manage'));
create policy public_read on packages for select using (is_active);

alter table package_services enable row level security;
create policy admin_full on package_services for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_package_services on package_services for all
  using (auth_has_permission('services.manage'))
  with check (auth_has_permission('services.manage'));
create policy staff_read on package_services for select using (auth_role_key() is not null);

alter table package_transactions enable row level security;
create policy admin_full on package_transactions for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_package_transactions on package_transactions for all
  using (auth_has_permission('sales.manage') or auth_has_permission('customers.manage'))
  with check (auth_has_permission('sales.manage') or auth_has_permission('customers.manage'));

alter table promotions enable row level security;
create policy admin_full on promotions for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_promotions on promotions for all
  using (auth_has_permission('marketing.manage'))
  with check (auth_has_permission('marketing.manage'));
create policy public_read on promotions for select using (is_active);

-- ---------------------------------------------------------------------------
-- Comunicaciones, formularios y auditoría
-- ---------------------------------------------------------------------------

alter table notification_templates enable row level security;
create policy admin_full on notification_templates for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_templates on notification_templates for all
  using (auth_has_permission('marketing.manage'))
  with check (auth_has_permission('marketing.manage'));
create policy staff_read on notification_templates for select using (auth_role_key() is not null);

alter table notifications enable row level security;
create policy admin_full on notifications for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_notifications on notifications for all
  using (auth_has_permission('appointments.manage') or auth_has_permission('marketing.manage'))
  with check (auth_has_permission('appointments.manage') or auth_has_permission('marketing.manage'));

alter table automation_jobs enable row level security;
create policy admin_full on automation_jobs for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_automation on automation_jobs for all
  using (auth_has_permission('marketing.manage'))
  with check (auth_has_permission('marketing.manage'));

alter table forms enable row level security;
create policy admin_full on forms for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_forms on forms for all
  using (auth_has_permission('customers.manage'))
  with check (auth_has_permission('customers.manage'));
create policy staff_read on forms for select using (auth_role_key() is not null);

alter table form_submissions enable row level security;
create policy admin_full on form_submissions for all using (auth_is_admin()) with check (auth_is_admin());
create policy manage_submissions on form_submissions for all
  using (auth_has_permission('customers.manage'))
  with check (auth_has_permission('customers.manage'));

alter table audit_logs enable row level security;
create policy admin_read on audit_logs for select using (auth_is_admin());
create policy system_insert on audit_logs for insert with check (auth_role_key() is not null);

-- ---------------------------------------------------------------------------
-- self_update_basic (arriba) permite que cada usuaria edite su propia fila de
-- profiles; sin este trigger podría auto-asignarse otro role_id o
-- reactivarse tras ser desactivada. Solo auth_is_admin() puede tocar esas
-- dos columnas.
-- ---------------------------------------------------------------------------

create or replace function prevent_profile_self_escalation()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if not auth_is_admin() and (new.role_id is distinct from old.role_id or new.is_active is distinct from old.is_active) then
    raise exception 'No autorizada para modificar role_id o is_active';
  end if;
  return new;
end;
$$;

create trigger prevent_self_escalation before update on profiles
  for each row execute function prevent_profile_self_escalation();
