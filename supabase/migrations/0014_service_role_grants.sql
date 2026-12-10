-- Heybella — 0014: privilegios de Postgres para service_role.
--
-- Mismo problema que 0007 (grants para anon/authenticated): el rol
-- service_role tiene BYPASSRLS, pero Postgres exige igualmente un GRANT a
-- nivel de tabla antes de evaluar nada. No se había concedido porque hasta
-- ahora ningún Route Handler usaba la service role key (portal público de
-- reservas: /api/availability y /api/reservas la necesitan para calcular
-- disponibilidad y crear una reserva sin sesión).

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant execute on functions to service_role;
