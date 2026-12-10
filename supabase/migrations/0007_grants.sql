-- Heybella — 0007: privilegios base de Postgres para anon/authenticated.
--
-- RLS (0005) define QUÉ filas puede ver/tocar cada rol, pero Postgres exige
-- además un GRANT a nivel de tabla antes de evaluar cualquier política: sin
-- esto, toda consulta autenticada falla con "permission denied for table"
-- independientemente de que la política RLS sea correcta. Esto no se había
-- concedido al crear el esquema (0001-0004), lo que bloqueaba el login real
-- (la Server Component no podía leer ni su propio `profiles`).

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;

grant execute on all functions in schema public to anon, authenticated;

-- Para que las migraciones futuras (Fase 2 en adelante) no repitan el mismo
-- bloqueo: cualquier tabla o función nueva creada por el mismo rol que aplica
-- las migraciones hereda estos privilegios automáticamente.
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant execute on functions to anon, authenticated;
