# Heybella

Plataforma de gestión para dos establecimientos de belleza en España. Desarrollado por Intelia.

Antes de tocar código, lee:

- [CLAUDE.md](./CLAUDE.md) — reglas de negocio no negociables y convenciones.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — stack y estructura del proyecto.
- [DATABASE.md](./DATABASE.md) — esquema de base de datos y migraciones.
- [ROADMAP.md](./ROADMAP.md) — plan de implementación por fases.
- [PROGRESS.md](./PROGRESS.md) — estado real, módulo por módulo (léelo antes de asumir que algo está hecho).
- [SECURITY.md](./SECURITY.md) — qué hay implementado en seguridad y qué falta.

## Puesta en marcha

```bash
npm install
cp .env.example .env.local   # rellenar con las credenciales del proyecto Supabase
npm run dev
```

Las migraciones SQL están en [`supabase/migrations/`](./supabase/migrations). Para aplicarlas contra un proyecto Supabase real:

```bash
supabase link --project-ref <tu-project-ref>
supabase db push
```

(o pegar cada archivo, en orden, en el SQL Editor del panel de Supabase).

## Comandos

```bash
npm run dev          # servidor de desarrollo
npm run lint          # ESLint
npm run typecheck     # tsc --noEmit
npm run build          # build de producción
```
