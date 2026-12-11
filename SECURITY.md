# SECURITY.md — Heybella

## Implementado

- **Autenticación**: Supabase Auth (email/password) para el personal. Sesión gestionada vía cookies httpOnly a través de `@supabase/ssr`; `src/middleware.ts` protege toda ruta que no sea pública o un webhook.
- **Autorización real en backend y base de datos**: roles y permisos son datos (`roles`, `permissions`, `role_permissions`), no un enum fijo ni un simple "ocultar botón". Toda tabla de negocio tiene Row Level Security habilitada (`supabase/migrations/0005_rls_policies.sql`), con funciones `auth_is_admin()`, `auth_has_location_access()` y `auth_has_permission()` como única fuente de verdad del permiso.
- **Protección contra escalada de privilegios**: un trigger (`prevent_profile_self_escalation`) impide que una usuaria cambie su propio `role_id` o se reactive, incluso con la política que le permite editar su propio perfil.
- **Prevención de dobles reservas a nivel de motor**: restricciones `EXCLUDE` (con `btree_gist`) en `appointment_services` y `appointment_allocations`, no solo una comprobación en la aplicación.
- **Variables de entorno**: `.env.example` documenta cada clave necesaria; ninguna credencial real está ni estará en el repositorio. `SUPABASE_SERVICE_ROLE_KEY` solo se usa en código de servidor (nunca en un Client Component): en los Route Handlers del portal público (`/api/availability`, `/api/reservas`, `/api/resenas`) y en los Server Components que necesitan leer datos sin sesión (`reservar/[establecimiento]/page.tsx`, `resenas/[appointment_id]/page.tsx` vía `src/lib/reviews.ts`) — todos saltándose RLS de forma deliberada y acotada; ninguno devuelve ni muestra datos de contacto de otras clientas ni de otras trabajadoras, solo lo necesario para reservar o valorar (hora, servicio, nombre de la profesional, nombre de pila de quien valora).
- **Portal público de reservas y reseñas — anti-bots y abuso**: `POST /api/reservas` y `POST /api/resenas` combinan honeypot (campo oculto que un bot rellena y una persona no — si llega relleno, se descarta la solicitud sin crear nada, respondiendo igual que un envío correcto), tiempo mínimo entre carga del formulario y envío (`src/lib/validations/public-booking.ts` y `src/lib/validations/review.ts`) y límite de intentos por IP (`src/lib/rate-limit.ts`, 5 cada 10 minutos). El límite por IP es en memoria, por proceso: válido para esta primera versión de un solo servidor, pero no sustituye una solución compartida entre instancias (p. ej. Redis) antes de un despliegue con más de un servidor. `POST /api/reservas` además rechaza una hora ya pasada (una fecha/hora manipulada a mano en la petición, no solo lo que deja elegir el selector).
- **Reseñas ligadas siempre a una cita real**: `reviews.appointment_id` es `unique` (evita doble valoración de la misma cita) y la elegibilidad (cita no cancelada/no-show y ya pasada) se revalida siempre en servidor contra la base real, nunca confiando en lo que mande el cliente.
- **Tipos de dinero**: `numeric(10,2)` en todas las columnas monetarias, nunca `float`.

## Pendiente (ver PROGRESS.md para el detalle)

- MFA para administradoras (Supabase Auth lo soporta; falta activarlo y construir el flujo de enrolamiento).
- Rate limiting sobre endpoints de autenticación (el del portal público de reservas ya está, ver arriba).
- Política de copias de seguridad y procedimiento de restauración documentado (depende de la configuración del proyecto Supabase real).
- Auditoría: la tabla `audit_logs` existe; falta instrumentar las Server Actions para que escriban en ella de forma sistemática.
- Revisión de cumplimiento RGPD/LOPDGDD/LSSI-CE por una persona con conocimiento legal — este documento no sustituye esa validación.

## Principios que no deben romperse

- El frontend nunca es la barrera de permisos. Una llamada directa a la API con una usuaria sin acceso debe fallar igual que a través de la UI (prueba obligatoria nº 15 del encargo).
- Ninguna clave privada se expone en el frontend. Ninguna credencial real se almacena en Git.
- No se despliega a producción ni se activan integraciones de pago/mensajería reales sin autorización explícita del usuario.
