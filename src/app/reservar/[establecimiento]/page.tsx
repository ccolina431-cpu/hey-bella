import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { EstablishmentPage } from "./establishment-page";

export default async function ReservarLocationPage({
  params,
}: {
  params: Promise<{ establecimiento: string }>;
}) {
  const { establecimiento } = await params;
  const supabase = await createClient();

  const { data: location } = await supabase
    .from("locations")
    .select("id, slug, name, address, timezone")
    .eq("slug", establecimiento)
    .eq("is_active", true)
    .maybeSingle();

  if (!location) notFound();

  // `staff`/`staff_locations` no tienen lectura pública (RLS): se consultan vía
  // service role, igual que /api/availability, y solo con columnas no sensibles
  // (nunca teléfono/email).
  const serviceRoleClient = createServiceRoleClient();

  const [{ data: categories }, { data: services }, { data: locationServices }, { data: staffAtLocation }] =
    await Promise.all([
      supabase.from("service_categories").select("id, name, display_order").order("display_order"),
      supabase
        .from("services")
        .select("id, category_id, name, description, duration_minutes")
        .eq("is_active", true)
        .order("name"),
      supabase
        .from("location_services")
        .select("service_id, price")
        .eq("location_id", location.id)
        .eq("is_active", true),
      serviceRoleClient.from("staff_locations").select("staff_id").eq("location_id", location.id),
    ]);

  const staffIds = (staffAtLocation ?? []).map((r) => r.staff_id);
  const { data: staffRows } =
    staffIds.length > 0
      ? await serviceRoleClient
          .from("staff")
          .select("id, display_name, calendar_color")
          .in("id", staffIds)
          .eq("is_active", true)
          .order("display_name")
      : { data: [] };

  const priceByService = new Map((locationServices ?? []).map((ls) => [ls.service_id, ls.price]));
  const offeredServices = (services ?? [])
    .filter((s) => priceByService.has(s.id))
    .map((s) => ({
      id: s.id,
      categoryId: s.category_id,
      name: s.name,
      description: s.description,
      durationMinutes: s.duration_minutes,
      price: priceByService.get(s.id)!,
    }));

  const categoriesWithServices = (categories ?? [])
    .map((c) => ({
      id: c.id,
      name: c.name,
      services: offeredServices.filter((s) => s.categoryId === c.id),
    }))
    .filter((c) => c.services.length > 0);

  return (
    <EstablishmentPage
      locationId={location.id}
      locationName={location.name}
      locationAddress={location.address}
      timeZone={location.timezone}
      categories={categoriesWithServices}
      staff={staffRows ?? []}
    />
  );
}
