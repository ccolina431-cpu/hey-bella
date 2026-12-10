# ROADMAP.md — Heybella

Plan de implementación por fases, tal como lo pide el encargo. El objetivo de los primeros 14 días es tener una **versión funcional para pruebas**, no un sistema listo para producción.

## Fase 1 — Arquitectura y cimientos (días 1–3)

- [x] Arquitectura del proyecto (Next.js + Supabase).
- [x] Esquema de base de datos completo (migraciones SQL versionadas).
- [x] Autenticación (Supabase Auth) y roles reales en backend + RLS.
- [x] Configuración de establecimientos (modelo de datos; falta UI de edición).
- [x] Diseño de interfaz base (shadcn/ui, paleta neutra, sidebar).
- [x] Navegación principal (11 módulos del menú).
- [x] Aplicar las migraciones contra un proyecto Supabase real y verificar RLS con datos reales.

## Fase 2 — Núcleo operativo (días 4–7)

- [x] CRM de clientas (ficha, historial, búsqueda, duplicados).
- [x] Catálogo de servicios (categorías, precios por establecimiento). Recursos (cabinas/salas) pendiente.
- [x] Gestión de trabajadoras (horarios, ausencias, servicios habilitados).
- [x] Motor de disponibilidad (cálculo de huecos respetando horario, ausencias, servicios habilitados, recursos).
- [x] Agenda (calendario por trabajadora/establecimiento, crear/mover/cancelar citas).

## Fase 3 — Cara pública y visibilidad (días 8–10)

- [ ] Portal público de reservas (`/reservar`, `/reservar/[establecimiento]`).
- [ ] Confirmaciones, modificación y cancelación de citas desde el portal.
- [ ] Dashboard principal con indicadores reales.

## Fase 4 — Operación diaria (días 11–14)

- [x] TPV básico (cobro de citas y servicios sueltos; productos sueltos pendientes de que exista Inventario con datos reales).
- [x] Caja básica (apertura, cierre, arqueo).
- [ ] Informes básicos (ventas, citas, ocupación).
- [ ] Asistente de importación inicial de clientas (Excel/CSV).
- [ ] Pruebas de las 17 verificaciones obligatorias de la sección 28 del encargo.
- [ ] Preparación del entorno de validación con la clienta.

## Segunda etapa (sin fecha fija)

- [ ] Inventario avanzado (transferencias entre establecimientos, consumibles por servicio).
- [ ] Comisiones avanzadas (reglas combinadas, liquidaciones).
- [ ] Bonos, tarjetas regalo y promociones.
- [ ] Marketing (plantillas, automatizaciones WhatsApp/correo).
- [ ] Formularios digitales y consentimientos.
- [ ] Pagos online (Stripe).
- [ ] WhatsApp Business Cloud API en producción.
- [ ] Agente de IA (solo tras validar que agenda y motor de reservas funcionan correctamente).
- [ ] Facturación fiscal definitiva (VERI*FACTU) — requiere validación legal/fiscal especializada antes de implementarse.

## Fuera de alcance (explícitamente excluido por el encargo)

SaaS multiempresa, marketplace, planes de suscripción, alta pública de nuevas empresas, `tenant_id`.
