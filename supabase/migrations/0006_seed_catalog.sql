-- Heybella — 0006: catálogo real de roles y permisos (configuración del
-- sistema, no datos de demostración)

insert into roles (key, name, description) values
  ('admin_general', 'Administradora general', 'Acceso total a ambos establecimientos, configuración e informes.'),
  ('encargada_establecimiento', 'Encargada de establecimiento', 'Gestión operativa del establecimiento asignado.'),
  ('recepcionista', 'Recepcionista', 'Registro de clientas, citas y cobros.'),
  ('trabajadora', 'Trabajadora / profesional', 'Consulta de agenda, citas, horarios y comisiones propias.')
on conflict (key) do nothing;

insert into permissions (key, description) values
  ('staff.manage', 'Gestionar trabajadoras, horarios y ausencias'),
  ('customers.manage', 'Crear y editar clientas'),
  ('customers.view', 'Consultar ficha completa de clientas'),
  ('customers.view_sensitive', 'Consultar notas sensibles de clientas (salud, etc.)'),
  ('appointments.manage', 'Crear, modificar y cancelar citas'),
  ('services.manage', 'Gestionar catálogo de servicios, tarifas y recursos'),
  ('inventory.manage', 'Gestionar inventario y proveedores'),
  ('sales.manage', 'Registrar ventas y cobros'),
  ('cash.manage', 'Abrir, cerrar y supervisar caja'),
  ('expenses.manage', 'Registrar gastos'),
  ('commissions.manage', 'Configurar y aprobar comisiones'),
  ('marketing.manage', 'Gestionar promociones, plantillas y automatizaciones'),
  ('reports.view', 'Consultar informes'),
  ('settings.manage', 'Configuración general de la empresa')
on conflict (key) do nothing;

-- admin_general: todos los permisos (además del bypass de auth_is_admin())
insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r cross join permissions p where r.key = 'admin_general'
on conflict do nothing;

insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r join permissions p
  on p.key in (
    'staff.manage', 'customers.manage', 'customers.view', 'appointments.manage',
    'inventory.manage', 'sales.manage', 'cash.manage', 'expenses.manage', 'reports.view'
  )
where r.key = 'encargada_establecimiento'
on conflict do nothing;

insert into role_permissions (role_id, permission_id)
select r.id, p.id from roles r join permissions p
  on p.key in ('customers.manage', 'customers.view', 'appointments.manage', 'sales.manage')
where r.key = 'recepcionista'
on conflict do nothing;

-- trabajadora: sin permisos de gestión; su acceso se resuelve por staff_id en
-- las políticas RLS (ve y actualiza únicamente lo que le corresponde).
