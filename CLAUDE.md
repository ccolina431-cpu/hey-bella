# CLAUDE.md — Heybella

Plataforma de gestión para dos establecimientos de belleza en España (Intelia → clienta particular). Referencia funcional: Fresha. **No** es un SaaS multiempresa, no es un marketplace, no tiene planes de suscripción, no hay alta pública de nuevas empresas.

Lee también: [ARCHITECTURE.md](./ARCHITECTURE.md), [DATABASE.md](./DATABASE.md), [ROADMAP.md](./ROADMAP.md), [PROGRESS.md](./PROGRESS.md), [SECURITY.md](./SECURITY.md).

## Reglas de negocio no negociables

- Una sola empresa (`company_settings`), dos establecimientos (`locations`). Nunca `tenant_id` ni arquitectura multiempresa.
- Todo módulo debe funcionar contra la base de datos real (Supabase/Postgres). Nada de datos simulados en producción ni `localStorage` como almacén principal.
- Los permisos se aplican en backend y en base de datos (RLS), nunca solo ocultando opciones de menú.
- No se marca un módulo como completado en PROGRESS.md sin haberlo probado.
- No se despliega a producción ni se contratan servicios externos sin autorización explícita del usuario.
- No se reproduce el diseño gráfico ni la marca de Fresha; solo se toma como referencia funcional.

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Supabase (Postgres, Auth, Storage, Realtime, RLS). Ver [ARCHITECTURE.md](./ARCHITECTURE.md) para el detalle completo y las integraciones (Stripe, Resend, WhatsApp Cloud API, OpenAI).

## Convenciones de código

- Server Components por defecto; `"use client"` solo donde haga falta interactividad.
- Acceso a datos vía Server Actions o Route Handlers (`src/app/api`), nunca consultas a Supabase directamente desde un Client Component salvo lectura en tiempo real explícita (Realtime).
- Validación de entrada con Zod en el límite del sistema (formularios y Server Actions), nunca confiar solo en la validación de cliente.
- Dinero: tipos numéricos exactos (`numeric` en Postgres, enteros de céntimos o `Decimal` en TS), nunca `float` para importes.
- Fechas: almacenar en UTC, convertir a la zona horaria del establecimiento (`Europe/Madrid` por defecto) solo en la capa de presentación.
- Un módulo no se declara terminado sin: lint, typecheck, prueba funcional (manual o automatizada) contra la base de datos real, y entrada correspondiente en PROGRESS.md.
- No añadir abstracciones, flags de features ni "compatibilidad hacia atrás" para funcionalidades que no existen todavía.

## Comandos

```bash
npm run dev        # servidor de desarrollo
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit
npm run build        # build de producción
```

## Estado del proyecto

Ver [PROGRESS.md](./PROGRESS.md) para el estado real, módulo por módulo. No asumir que algo está implementado por estar descrito en este documento o en el encargo original.
