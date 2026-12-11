-- Bucket de Storage para fotos reales de cada establecimiento, mostradas en
-- la galería del portal público de reservas (/reservar/[establecimiento]).
-- Público de lectura (las fotos se sirven directamente en una web pública);
-- solo admin_general puede subir o borrar.

insert into storage.buckets (id, name, public)
values ('location-photos', 'location-photos', true)
on conflict (id) do nothing;

create policy admin_upload_location_photos on storage.objects for insert
  with check (bucket_id = 'location-photos' and public.auth_is_admin());

create policy admin_delete_location_photos on storage.objects for delete
  using (bucket_id = 'location-photos' and public.auth_is_admin());
