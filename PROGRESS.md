# PROGRESS.md — Heybella

Estado real del proyecto. Se actualiza al completar cada funcionalidad — nunca se marca un módulo como hecho sin haberlo probado contra la base de datos real.

**Última actualización: 2026-12-10.**

## Estado de la base de datos

**Proyecto Supabase real creado y migrado.** Proyecto `heybella` (ref `hnugdertbbbkutlwyhcj`, región EU/Ireland). Las 9 migraciones (`0001` → `0009`) se aplicaron, en orden, contra este proyecto real desde el SQL Editor del panel de Supabase — incluida la corrección `tsrange` → `tstzrange` detectada al ejecutar `0002_catalog_and_agenda.sql` (ver DATABASE.md). `.env.local` tiene las credenciales reales del proyecto (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`); no están en Git. El servidor de desarrollo arranca sin errores de conexión contra este proyecto real.

**Primera usuaria administradora creada y login verificado end-to-end.** Alta en Supabase Auth (email `ccolina431@gmail.com`, contraseña fijada por el propio usuario) y fila correspondiente insertada en `profiles` con `role_id = admin_general`, verificada por consulta directa (`role_key = admin_general`, `is_active = true`). Login probado en `/login` contra el proyecto real: entra correctamente a `/admin/dashboard`.

**Migraciones añadidas durante la depuración del login (0007–0009):**

- `0007_grants.sql`: `GRANT` base a los roles `anon`/`authenticated` sobre tablas y funciones de `public`, más `ALTER DEFAULT PRIVILEGES` para tablas futuras. Sin esto, cualquier consulta autenticada (incluida la del propio login) fallaba con "permission denied" (42501): RLS correcta no basta si falta el GRANT de tabla subyacente.
- `0008_fix_rls_recursion.sql`: tres funciones `SECURITY DEFINER` nuevas (`auth_staff_works_on_appointment`, `auth_appointment_location_access`, `auth_staff_has_customer_appointment`) y reescritura de las políticas RLS de `appointments`, `appointment_services` y `customers` que se referenciaban circularmente entre sí (error 42P17 "infinite recursion detected in policy").
- `0009_search_unaccent.sql`: extensión `unaccent` + wrapper `f_unaccent()` (immutable) + función `search_customers(search_term, max_rows)` (`SECURITY INVOKER`, respeta RLS) para búsqueda de clientas insensible a acentos (ej. "lucia" encuentra "Lucía").

Ambos bugs de login (grants + recursión RLS) se diagnosticaron con llamadas REST directas contra la API de Supabase usando el token de sesión real de la usuaria, y se verificaron del mismo modo antes de volver a probar la UI.

**Migración `0010_seed_real_catalog.sql`:** carga el catálogo real de servicios del negocio (16 categorías, 79 servicios, precio por establecimiento) extraído con autorización explícita del usuario desde su cuenta real de Fresha (`partners.fresha.com`). No son datos de demostración: son la configuración real del negocio, igual que `0006_seed_catalog.sql`.

**Migración `0011_seed_real_staff.sql`:** carga el equipo real del negocio (4 trabajadoras: Jessica Hernández, Auri Rodríguez, Gaby Ramirez y María hair Ruiz de zaratw — nombre conservado tal cual se extrajo, sin "corregir" posibles erratas, según la regla de no simular ni alterar datos reales), cada una vinculada a su establecimiento real vía `staff_locations`. Extraído con autorización explícita del usuario desde su cuenta real de Fresha.

**Utilidades nuevas:** `src/lib/timezone.ts` (conversión UTC ↔ hora local de establecimiento, por defecto `Europe/Madrid`, con soporte DST vía `Intl.DateTimeFormat`) y `src/lib/weekdays.ts` (convención 0=Lunes…6=Domingo para `staff_schedules.weekday`), ambas pensadas para reutilizarse en el motor de disponibilidad y la agenda.

**Sigue pendiente:**

1. Regenerar `src/types/database.ts` desde el esquema real ya aplicado (sustituir el tipo escrito a mano; por ahora se amplía módulo a módulo según se usa).
2. Fase 2 del ROADMAP completa (equipo, disponibilidad, agenda). Definir con el usuario la siguiente prioridad (Fase 3 u otro módulo de Fase 1 pendiente: Ventas/TPV, Caja).

## Módulos — estado

| Módulo | Estado | Notas |
|---|---|---|
| Arquitectura del proyecto | ✅ Hecho | Next.js 16 (App Router) + TS + Tailwind 4 + shadcn/ui, scaffolding completo. |
| Esquema de base de datos | ✅ Aplicado | 11 migraciones SQL aplicadas contra el proyecto Supabase real `heybella`, ~48 tablas, RLS completo, restricción anti doble-reserva, grants base y funciones `SECURITY DEFINER` sin recursión. Ver DATABASE.md. |
| Autenticación | ✅ Hecho y probado | Login con Supabase Auth contra el proyecto real, probado end-to-end con la primera usuaria administradora; middleware de protección verificado (redirige correctamente sin sesión). |
| Roles y permisos | ✅ Escrito, aplicado y probado | Seed de 4 roles de personal + catálogo de permisos aplicado (`0006_seed_catalog.sql`); verificado con usuaria real `admin_general`. |
| Navegación principal / layout | ✅ Hecho | Sidebar oscura (estilo "inspirado, no clon") con los 11 módulos, topbar con selector de establecimiento, avatar de iniciales y menú de usuaria. |
| Selector de establecimiento | ✅ Hecho (preferencia de UI) | Cookie de preferencia; el filtrado real de datos se hace vía RLS, no solo en cliente. |
| Dashboard | 🚧 Shell | Una tarjeta de ejemplo (citas de hoy) consultando la BD real; el resto de indicadores de la sección 7 del encargo están pendientes. |
| Agenda | ✅ Hecho y probado | Calendario de día por establecimiento activo (cookie de preferencia; si está en "todos los establecimientos" usa el primero activo), columnas por trabajadora, cuadrícula de horas (franja por defecto 08:00–21:00, se amplía automáticamente si hay `staff_schedules` fuera de ese rango). Crear cita: clic en una celda vacía preselecciona trabajadora y hora; selector de clienta vía combobox (`cmdk`) contra la RPC real `search_customers`; servicio filtrado a los habilitados para la trabajadora elegida (`staff_services`) con precio real de `location_services`; duración de bloqueo = `duration_minutes + prep_minutes + cleanup_minutes` (igual que el motor de disponibilidad), inserta `appointments` + `appointment_services`. Mover cita: cambia trabajadora/fecha/hora de una cita existente. Cancelar cita: motivo opcional, marca `status = cancelled` en la cita y su servicio, se muestra tachada y en gris en la cuadrícula. Doble defensa anti solape: comprobación explícita de ausencias/citas antes de insertar (mensaje claro al usuario) y la restricción de exclusión de Postgres como última línea (capturada y traducida al mismo mensaje). No usa drag-and-drop (fuera de alcance de esta primera versión; mover una cita se hace editando trabajadora/fecha/hora en un formulario). Probado end-to-end contra la BD real: alta con clienta/servicio/trabajadora reales, bloqueo correcto de un segundo intento solapado, mover, cancelar, vuelta al estado vacío tras limpiar. Se encontró y corrigió un bug real de Base UI (`nativeButton` inconsistente en el botón del combobox de clienta). Datos de prueba (`QA Agenda Test`, `staff_services` temporal) eliminados tras verificar. |
| Clientes (CRM) | ✅ Hecho y probado | Alta, listado, ficha de detalle, edición y baja lógica (soft delete) probados contra la BD real; búsqueda por nombre/teléfono/email insensible a acentos vía RPC `search_customers` (migración `0009`). Datos de prueba (`Lucía Pérez QA`) eliminados tras verificar. |
| Ventas / TPV | ⛔ No iniciado | Idem. |
| Caja | ⛔ No iniciado | Idem. |
| Servicios (catálogo) | ✅ Hecho y probado | Categorías y servicios con precio por establecimiento (`location_services`); alta, edición y activar/desactivar probados contra la BD real. Catálogo real del negocio (16 categorías, 79 servicios) cargado como datos reales mediante migración `0010_seed_real_catalog.sql`, a partir de la extracción autorizada de la cuenta Fresha real de la clienta — no son datos de demostración. Pendiente para una siguiente iteración: gestión de recursos/cabinas (`resources`, `service_resources`). |
| Motor de disponibilidad | ✅ Hecho y probado | Cálculo de huecos disponibles (`src/lib/availability.ts`, función pura) a partir de horario recurrente (`staff_schedules`, respetando `effective_from`/`effective_to`), ausencias (`staff_absences`), citas ya reservadas (`appointment_services`) y recursos requeridos por el servicio (`service_resources`/`appointment_allocations`, hoy sin datos reales — ver nota de Catálogo). Expuesto vía `GET /api/availability` (`location_id`, `service_id`, `date`, `staff_id` opcional), pensado para reutilizarse desde la Agenda y, más adelante, el portal público de reservas. Probado end-to-end contra la BD real con datos de prueba (trabajadora y servicio reales, horario/ausencia/cita temporales) verificando huecos, bloqueo por ausencia y por cita, y día sin horario; se detectó y corrigió un bug real durante esta prueba: las comparaciones de solape usaban cadenas ISO en bruto, y las marcas de tiempo calculadas (`.toISOString()`, con `.000Z`) no comparan de forma fiable como cadena de texto contra las que devuelve Postgres (con `+00:00`), lo que rompía el caso de huecos justo en el límite de una ausencia o cita; se corrigió comparando milisegundos desde época (`Date.parse`) en vez de cadenas. Datos de prueba eliminados tras verificar. Pendiente: gestión de recursos/cabinas con datos reales (mismo pendiente que Catálogo). |
| Equipo | ✅ Hecho y probado | Alta, listado, ficha de detalle y edición de trabajadoras; establecimientos asignados; horarios recurrentes semanales (`staff_schedules`); ausencias (vacaciones/baja/descanso/otro) con conversión UTC↔`Europe/Madrid` verificada contra la BD real (`src/lib/timezone.ts`); checklist de servicios habilitados por trabajadora (`staff_services`); activar/desactivar. Probado end-to-end contra la BD real; datos de prueba (`QA Test Trabajadora`, horario y ausencia de prueba) eliminados tras verificar. Equipo real del negocio (4 trabajadoras) cargado como datos reales mediante migración `0011_seed_real_staff.sql`, a partir de la extracción autorizada de la cuenta Fresha real de la clienta — no son datos de demostración. De paso se corrigió un bug preexistente (no introducido en este módulo) en los `Select` de Base UI que mostraban el valor crudo en vez de la etiqueta cuando no recibían la prop `items`; afectaba también a Catálogo y Clientes. |
| Inventario | ⛔ No iniciado | Idem. |
| Marketing | ⛔ No iniciado | Idem. |
| Informes | ⛔ No iniciado | Idem. |
| Configuración | ⛔ No iniciado | Idem. |
| Portal público de reservas | ⛔ No iniciado | Fase 3. |
| Integraciones (Stripe/Resend/WhatsApp/OpenAI) | ⛔ No iniciado | Interfaces previstas en ARCHITECTURE.md; sin credenciales ni activación. |
| Datos de demostración | ⛔ No iniciado | Se generarán en `supabase/seed_demo.sql`, separados de las migraciones de esquema, una vez haya un proyecto donde probarlos. |

## Decisiones registradas

- Clienta final no tiene fila en `profiles`/`auth.users`; vive en `customers` y reserva sin cuenta (ver DATABASE.md).
- `cacheComponents` de Next 16 se desactivó: el panel es inherentemente dinámico (sesión, permisos) y esa función no aporta valor aquí; habría exigido envolver cada página en Suspense sin beneficio real.
- Convención `middleware.ts` (no `proxy.ts`): Next 16.5 avisa que está en desuso, pero sigue siendo soportada; se deja así para no introducir riesgo sin necesidad — revisar cuando Next publique la migración estable.
- Dirección visual "inspirado, no clon": por pedido explícito del usuario de acercar el diseño a Fresha, y dado que CLAUDE.md prohíbe reproducir su diseño gráfico/marca, se adoptaron patrones generales de UX de panel de gestión de salones (sidebar oscura, layout en tarjetas, agenda tipo calendario) con paleta y tipografía propias de Heybella (acento vino/rosa `oklch(0.4 0.12 17)`, no los colores de Fresha).

## Verificaciones obligatorias (sección 28 del encargo)

Ninguna de las 17 verificaciones puede ejecutarse todavía de forma significativa: dependen de módulos no construidos (agenda, CRM, TPV, caja) y de una base de datos real. Se irán marcando aquí a medida que cada una se pueda probar de verdad.
