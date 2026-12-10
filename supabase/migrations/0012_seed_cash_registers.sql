-- Heybella — 0012: caja principal por establecimiento activo

insert into cash_registers (location_id, name)
select l.id, 'Caja principal'
from locations l
where l.is_active = true
  and not exists (select 1 from cash_registers cr where cr.location_id = l.id);
