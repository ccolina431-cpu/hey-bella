-- Heybella — 0009: búsqueda de clientas insensible a tildes.
--
-- Probado contra datos reales: buscar "lucia" no encontraba a "Lucía" porque
-- `ilike` compara literalmente. En España es habitual teclear sin tildes
-- (recepción, prisa), así que la búsqueda debe ignorarlas en ambos lados.

create extension if not exists unaccent schema public;

-- unaccent() depende de un diccionario de configuración, así que Postgres no
-- la considera IMMUTABLE por defecto y no se puede usar en una expresión
-- indexable sin envolverla.
create or replace function f_unaccent(text)
returns text
language sql immutable parallel safe strict set search_path = public
as $$
  select unaccent($1);
$$;

create or replace function search_customers(search_term text, max_rows int default 100)
returns setof customers
language sql stable
as $$
  select c.*
  from customers c
  where c.deleted_at is null
    and (
      search_term is null or btrim(search_term) = ''
      or f_unaccent(c.first_name || ' ' || coalesce(c.last_name, '')) ilike '%' || f_unaccent(search_term) || '%'
      or c.phone ilike '%' || search_term || '%'
      or c.email ilike '%' || search_term || '%'
    )
  order by c.first_name
  limit max_rows;
$$;
