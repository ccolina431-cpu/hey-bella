# ARCHITECTURE.md — Heybella

## Visión general

Aplicación web única (Next.js, App Router) con:

- **Panel administrativo** (`/admin/...`): agenda, clientas, ventas, caja, servicios, equipo, inventario, marketing, informes, configuración. Acceso autenticado, con roles y permisos por establecimiento.
- **Portal público de reservas** (`/reservar`, `/reservar/[localSlug]`): sin autenticación para la clienta final, flujo de reserva online.
- **API interna**: Server Actions y Route Handlers (`src/app/api/**`) para operaciones que requieren lógica de servidor (reservas con bloqueo transaccional, webhooks de Stripe/WhatsApp, envíos programados).

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons |
| Gráficos | Recharts |
| Calendario | FullCalendar (`@fullcalendar/react` + plugins daygrid/timegrid/interaction/resource-timegrid) |
| Formularios | React Hook Form + Zod |
| Backend / datos | Supabase (Postgres, Auth, Storage, Realtime), Row Level Security |
| Lógica de servidor | Next.js API Routes y Server Actions |
| Pagos | Stripe (modo test hasta autorización explícita de producción) |
| Email | Resend |
| WhatsApp | WhatsApp Business Cloud API (plantillas aprobadas) |
| IA (fase 2) | OpenAI API, solo lectura de disponibilidad/precios reales vía las APIs internas |
| Infra | GitHub, Docker (opcional para Supabase local), Vercel o VPS, base de datos en la UE |

## Estructura de carpetas (objetivo)

```
src/
  app/
    (public)/reservar/...          # portal público de reservas
    (admin)/admin/...              # panel autenticado
      dashboard/
      agenda/
      clientes/
      ventas/
      caja/
      servicios/
      equipo/
      inventario/
      marketing/
      informes/
      configuracion/
    api/
      webhooks/stripe/
      webhooks/whatsapp/
      reservas/
      ...
  components/
    ui/           # shadcn/ui (generado)
    layout/       # sidebar, topbar, selector de establecimiento
    agenda/
    ...
  lib/
    supabase/     # clientes server/browser, middleware de sesión
    auth/         # helpers de roles y permisos
    validations/  # esquemas Zod compartidos
    utils.ts
  types/
    database.ts   # tipos generados desde el esquema de Supabase
supabase/
  migrations/     # migraciones SQL versionadas
  seed.sql        # datos de demostración
```

## Multi-establecimiento (no multi-empresa)

- Una única fila en `company_settings`.
- N filas en `locations` (en la práctica, 2). Todo módulo de datos (agenda, ventas, caja, inventario, gastos) se filtra por `location_id`.
- El selector superior (Todos / Establecimiento 1 / Establecimiento 2) fija el contexto de establecimiento activo en el cliente (cookie/estado) y se reenvía a cada consulta; el backend vuelve a validar el permiso del usuario sobre ese `location_id` en cada petición — el filtro de UI nunca es la única barrera.
- Una trabajadora puede estar en `staff_locations` para ambos establecimientos, con horarios (`staff_schedules`) distintos por local; la disponibilidad se calcula por combinación trabajadora+local+franja.

## Autenticación y permisos

- Supabase Auth para el panel administrativo (email/password + MFA para administradoras). La clienta final no necesita cuenta para reservar (flujo por teléfono/correo + enlace seguro para gestionar su cita).
- Tabla `profiles` vinculada a `auth.users`; `roles` y `permissions` definen capacidades; `user_locations` define a qué establecimientos tiene acceso cada usuario.
- Los 5 roles del encargo (administradora general, encargada de establecimiento, recepcionista, trabajadora, clienta final) se implementan como filas de `roles`, no como enum fijo, para poder ajustarlos sin migración.
- **Row Level Security en todas las tablas con datos de negocio.** Las políticas RLS son la fuente de verdad del permiso; el frontend oculta opciones solo como mejora de experiencia, nunca como control de acceso real.

## Motor de disponibilidad y reservas

Ver [DATABASE.md](./DATABASE.md#reservas-sin-dobles-reservas) para el detalle de las restricciones a nivel de base de datos (exclusion constraints / transacciones serializables) que impiden dobles reservas incluso ante intentos simultáneos.

## Zona horaria y localización

- Fechas y horas se almacenan en UTC (`timestamptz`).
- Zona horaria configurable por establecimiento, `Europe/Madrid` por defecto; la conversión a hora local (con cambios de horario de verano/invierno) ocurre en la capa de presentación y en el cálculo de disponibilidad, usando una librería con soporte IANA (no offsets fijos).
- Idioma es-ES, moneda EUR, formato de fecha DD/MM/AAAA, reloj de 24h, prefijo telefónico +34.

## Despliegue

- Desplegado en Railway (proyecto `heybella`, servicio `heybella-web`), autorizado explícitamente por el usuario. URL pública: `https://heybella-web-production.up.railway.app`.
- Apunta al mismo proyecto Supabase real (`hnugdertbbbkutlwyhcj`) que el entorno de desarrollo local — no hay entorno de staging separado todavía.
- Variables de entorno (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_DEFAULT_TIMEZONE`) configuradas directamente en Railway, nunca en el repositorio.
- Desplegado con `railway up` (subida directa del directorio local, respetando `.gitignore`). El repositorio no tiene remoto en GitHub todavía, así que no hay despliegue automático al hacer commit — cada cambio requiere repetir `railway up` manualmente hasta que se conecte un repositorio.

## Integraciones externas (estado)

Todas estas integraciones se dejan con interfaz y cola de trabajo preparadas, pero **inactivas y claramente marcadas como tales** hasta tener credenciales reales (ver `.env.example` y PROGRESS.md):

- Stripe: pagos online del portal de reservas (fase 2).
- Resend: correos transaccionales (confirmaciones, recordatorios).
- WhatsApp Business Cloud API: confirmaciones/recordatorios vía plantillas aprobadas.
- OpenAI: agente de IA (fase 2), solo tras validar que agenda y motor de reservas funcionan correctamente.

## Decisiones pendientes de validación legal/fiscal

No se implementa facturación fiscal definitiva (VERI*FACTU y requisitos asociados) sin validación especializada. El TPV genera un **justificante interno de venta**, nunca presentado como factura fiscal.
