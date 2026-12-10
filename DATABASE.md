# DATABASE.md — Heybella

Postgres (Supabase). Migraciones versionadas en [`supabase/migrations/`](./supabase/migrations). UUID como clave primaria en todas las tablas de negocio. Sin `tenant_id`: una sola empresa, N establecimientos (`locations`).

## Índice de migraciones

| Archivo | Contenido |
|---|---|
| `0001_core_and_identity.sql` | extensiones, `company_settings`, `locations`, `roles`, `permissions`, `role_permissions`, `profiles`, `user_locations`, `staff` y sus tablas asociadas, `customers` y sus tablas asociadas |
| `0002_catalog_and_agenda.sql` | `service_categories`, `services`, `location_services`, `resources`, `service_resources`, `staff_services`, `appointments` y sus tablas asociadas, `waiting_list` |
| `0003_commerce.sql` | `products`, `suppliers`, `inventory`, `inventory_movements`, `stock_transfers`, `sales`, `sale_items`, `payments`, `refunds`, `cash_registers`, `cash_sessions`, `cash_movements`, `expenses`, `commission_rules`, `commissions`, `packages`, `package_services`, `package_transactions`, `promotions` |
| `0004_comms_forms_audit.sql` | `notifications`, `notification_templates`, `automation_jobs`, `forms`, `form_submissions`, `audit_logs` |
| `0005_rls_policies.sql` | funciones helper de autorización + `ENABLE ROW LEVEL SECURITY` y políticas en todas las tablas |
| `0006_seed_catalog.sql` | catálogo real de roles y permisos (no son datos ficticios: son la configuración del sistema) |
| `0007_grants.sql` | `GRANT` base a `anon`/`authenticated` sobre tablas y funciones de `public` + `ALTER DEFAULT PRIVILEGES` para tablas futuras |
| `0008_fix_rls_recursion.sql` | funciones `SECURITY DEFINER` (`auth_staff_works_on_appointment`, `auth_appointment_location_access`, `auth_staff_has_customer_appointment`) y reescritura de políticas de `appointments`/`appointment_services`/`customers` para eliminar referencia circular en RLS |
| `0009_search_unaccent.sql` | extensión `unaccent`, wrapper `f_unaccent()` (immutable) y función `search_customers(search_term, max_rows)` para búsqueda de clientas insensible a acentos |
| `0010_seed_real_catalog.sql` | catálogo real de servicios del negocio (16 categorías, 79 servicios, precio por establecimiento) — datos reales extraídos de la cuenta Fresha de la clienta con su autorización explícita, no datos de demostración |
| `0011_seed_real_staff.sql` | equipo real del negocio (4 trabajadoras con su establecimiento asignado) — datos reales extraídos de la cuenta Fresha de la clienta con su autorización explícita, no datos de demostración |

Los **datos de demostración** (dos establecimientos, ocho trabajadoras, cincuenta clientas, etc. — sección "Datos de demostración" del encargo) van aparte, en `supabase/seed_demo.sql`, y nunca se aplican junto a las migraciones de esquema.

## Decisiones de diseño relevantes

- **Roles como datos, no `enum`.** `roles` y `permissions` son tablas; `role_permissions` las une. Esto permite ajustar permisos sin migración, cumpliendo "implementar permisos reales en el backend y en la base de datos".
- **Clienta final no es un `role` de `profiles`.** El personal (administradora, encargada, recepcionista, trabajadora) inicia sesión vía Supabase Auth y tiene fila en `profiles`. La clienta final reserva sin cuenta (portal público) y gestiona su cita mediante un enlace firmado de un solo uso o autenticación ligera; sus datos viven en `customers`, no en `profiles`/`auth.users`. Esto evita mezclar el modelo de permisos de staff con el acceso de clientas.
- **Precio histórico.** `location_services.price` es el precio vigente; cada venta (`sale_items`) y cada servicio de cita (`appointment_services`) guarda su propio `unit_price`/`price` en el momento de la operación, para no alterar historial si cambia la tarifa.
- **Dinero:** columnas `numeric(10,2)`, nunca `float`.
- **Fechas:** `timestamptz` en UTC; la zona horaria vive en `locations.timezone` (IANA, por defecto `Europe/Madrid`) y la conversión ocurre en la aplicación con una librería con soporte de DST, nunca con offsets fijos.

## Reservas sin dobles reservas

Las citas se dividen en `appointments` (cabecera: clienta, establecimiento, estado) y `appointment_services` (una fila por servicio+trabajadora+franja horaria dentro de la cita). Dos mecanismos impiden la doble reserva incluso ante intentos simultáneos:

1. **Restricción de exclusión a nivel de base de datos** sobre `appointment_services`, usando la extensión `btree_gist`:

   ```sql
   alter table appointment_services
     add constraint no_overlapping_staff_bookings
     exclude using gist (
       staff_id with =,
       tstzrange(starts_at, ends_at) with &&
     ) where (status not in ('cancelled'));
   ```

   Esto hace que Postgres rechace, a nivel de motor, dos franjas solapadas para la misma trabajadora — no depende de que la aplicación "revise antes de guardar", que es precisamente la condición de carrera que falla cuando dos clientas reservan a la vez.

2. **Restricción equivalente sobre `appointment_allocations`** (recursos/cabinas), misma técnica, por `resource_id`.

3. **Revalidación de disponibilidad en la transacción de confirmación**: la Server Action que confirma una reserva vuelve a comprobar horario laboral (`staff_schedules`), ausencias (`staff_absences`) y servicios habilitados (`staff_services`) dentro de la misma transacción que el `INSERT`, para dar un mensaje de error claro en vez de depender solo del error de restricción de Postgres (que sigue siendo la última línea de defensa).

## RLS — enfoque general

Toda tabla con datos de negocio tiene `ENABLE ROW LEVEL SECURITY` y, como mínimo, una política de `SELECT`/`INSERT`/`UPDATE`/`DELETE` basada en:

- `auth_role_key()`: rol del usuario autenticado.
- `auth_has_location_access(location_id)`: si el usuario tiene acceso a ese establecimiento (administradora general: todos; resto: según `user_locations`).
- `auth_has_permission(permission_key)`: si el rol del usuario tiene el permiso concreto (ej. `cash.close`, `reports.view_financial`).

Estas funciones son `SECURITY DEFINER` con `search_path` fijo, documentadas en `0005_rls_policies.sql`. El frontend nunca es la barrera de permisos: una llamada directa a la API con un usuario sin acceso debe fallar igual que si se usara la UI (prueba obligatoria nº 15 del encargo).

**RLS no basta sin `GRANT` de tabla.** Postgres comprueba el `GRANT` a nivel de tabla *antes* de evaluar las políticas RLS. `0005_rls_policies.sql` definió las políticas pero no otorgó `GRANT` explícito a `anon`/`authenticated`; el síntoma fue "permission denied for table X" (42501) incluso con políticas correctas, incluyendo el login (la consulta de `profiles` que hace la propia sesión). Corregido en `0007_grants.sql`.

**RLS circular entre tablas.** Dos políticas que se consultan mutuamente en subconsultas `EXISTS` sin pasar por `SECURITY DEFINER` producen "infinite recursion detected in policy" (42P17). Ocurría entre `appointments` y `appointment_services`. Corregido en `0008_fix_rls_recursion.sql` envolviendo cada comprobación cruzada en su propia función `SECURITY DEFINER`, siguiendo el patrón ya usado por `auth_has_location_access`/`auth_is_admin`.

Ambos bugs se diagnosticaron y verificaron con llamadas REST directas a la API de Supabase usando el token de sesión real de una usuaria, antes de volver a probar la UI.

## Estado de aplicación

**Aplicadas.** Las 10 migraciones se ejecutaron, en orden, contra el proyecto Supabase real `heybella` (ref `hnugdertbbbkutlwyhcj`, EU/Ireland) desde el SQL Editor del panel. Al aplicar `0002_catalog_and_agenda.sql` se detectó y corrigió un error real (`tsrange` no existe para columnas `timestamptz`; la función correcta es `tstzrange`) — las dos restricciones `EXCLUDE` de este documento y de la migración ya usan `tstzrange`. Ver [PROGRESS.md](./PROGRESS.md) para el estado módulo por módulo y los pasos pendientes.
