# SECURITY.md — Heybella

## Implementado

- **Autenticación**: Supabase Auth (email/password) para el personal. Sesión gestionada vía cookies httpOnly a través de `@supabase/ssr`; `src/middleware.ts` protege toda ruta que no sea pública o un webhook.
- **Autorización real en backend y base de datos**: roles y permisos son datos (`roles`, `permissions`, `role_permissions`), no un enum fijo ni un simple "ocultar botón". Toda tabla de negocio tiene Row Level Security habilitada (`supabase/migrations/0005_rls_policies.sql`), con funciones `auth_is_admin()`, `auth_has_location_access()` y `auth_has_permission()` como única fuente de verdad del permiso.
- **Protección contra escalada de privilegios**: un trigger (`prevent_profile_self_escalation`) impide que una usuaria cambie su propio `role_id` o se reactive, incluso con la política que le permite editar su propio perfil.
- **Prevención de dobles reservas a nivel de motor**: restricciones `EXCLUDE` (con `btree_gist`) en `appointment_services` y `appointment_allocations`, no solo una comprobación en la aplicación.
- **Variables de entorno**: `.env.example` documenta cada clave necesaria; ninguna credencial real está ni estará en el repositorio. `SUPABASE_SERVICE_ROLE_KEY` solo se usa en código de servidor (nunca en un Client Component), y únicamente en los dos Route Handlers del portal público (`/api/availability`, `/api/reservas`) que, al no haber sesión, necesitan calcular disponibilidad y crear una reserva saltándose RLS de forma deliberada y acotada — la respuesta de ambos endpoints nunca incluye datos de contacto de otras clientas ni de otras trabajadoras, solo lo necesario para reservar (hora, servicio, nombre de la profesional).
- **Portal público de reservas — anti-bots y abuso**: `POST /api/reservas` combina honeypot (campo oculto que un bot rellena y una persona no — si llega relleno, se descarta la solicitud sin crear nada, respondiendo igual que un envío correcto), tiempo mínimo entre carga del formulario y envío (`src/lib/validations/public-booking.ts`, `src/app/api/reservas/route.ts`) y límite de intentos por IP (`src/lib/rate-limit.ts`, 5 cada 10 minutos). El límite por IP es en memoria, por proceso: válido para esta primera versión de un solo servidor, pero no sustituye una solución compartida entre instancias (p. ej. Redis) antes de un despliegue con más de un servidor.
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
