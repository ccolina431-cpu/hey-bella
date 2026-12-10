-- Heybella — 0013: permite lectura pública de establecimientos activos,
-- necesaria para el portal público de reservas (/reservar).
-- Mismo patrón "public_read using (is_active)" ya usado en services y
-- location_services (0005_rls_policies.sql).

create policy public_read on locations for select using (is_active);
