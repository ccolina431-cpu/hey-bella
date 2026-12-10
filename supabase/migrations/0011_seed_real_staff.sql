-- Heybella — 0011: equipo real del negocio (datos reales extraídos con
-- autorización explícita del usuario desde su cuenta real de Fresha; no son
-- datos de demostración).

do $$
declare
  v_location_id uuid := '4c195898-b0d0-4d92-9ed6-58ed449dc85d';
  v_staff_id uuid;
begin

  insert into staff (display_name, position, email, phone, calendar_color)
    values ('Jessica Hernández', null, 'jessica030208h@gmail.com', '+34 604 24 04 02', '#9f1239')
    returning id into v_staff_id;
  insert into staff_locations (staff_id, location_id) values (v_staff_id, v_location_id);

  insert into staff (display_name, position, email, phone, calendar_color)
    values ('Auri Rodríguez', 'Propietaria del espacio de trabajo', 'aurisalondebelleza@gmail.com', '+34 614 14 76 25', '#0f766e')
    returning id into v_staff_id;
  insert into staff_locations (staff_id, location_id) values (v_staff_id, v_location_id);

  insert into staff (display_name, position, email, phone, calendar_color)
    values ('Gaby Ramirez', 'stylist', 'gabyalexandraramirez.25@gmail.com', '+34 613 94 60 48', '#7c3aed')
    returning id into v_staff_id;
  insert into staff_locations (staff_id, location_id) values (v_staff_id, v_location_id);

  insert into staff (display_name, position, email, phone, calendar_color)
    values ('María hair Ruiz de zaratw', 'stylist', 'maryneyra0118@gmail.com', '+34 624 99 81 70', '#b45309')
    returning id into v_staff_id;
  insert into staff_locations (staff_id, location_id) values (v_staff_id, v_location_id);

end $$;
