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
    .select("id, slug, name, address, timezone, photos")
    .eq("slug", establecimiento)
    .eq("is_active", true)
    .maybeSingle();

  if (!location) notFound();

  // `staff`/`staff_locations` no tienen lectura pública (RLS): se consultan vía
  // service role, igual que /api/availability, y solo con columnas no sensibles
  // (nunca teléfono/email).
  const serviceRoleClient = createServiceRoleClient();

  const [{ data: categories }, { data: services }, { data: locationServices }, { data: staffAtLocation }, { data: reviewRows }] =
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
      // Mismo motivo que staff: `customers`/`staff` no tienen lectura pública,
      // así que resolvemos nombre de clienta/trabajadora vía service role,
      // solo con el nombre de pila y el nombre visible (nunca contacto).
      serviceRoleClient
        .from("reviews")
        .select("id, rating, comment, created_at, customer:customer_id(first_name), staff:staff_id(display_name)")
        .eq("location_id", location.id)
        .order("created_at", { ascending: false }),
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

  type ReviewRow = {
    id: string;
    rating: number;
    comment: string | null;
    created_at: string;
    customer: { first_name: string } | null;
    staff: { display_name: string } | null;
  };
  const reviews = ((reviewRows ?? []) as unknown as ReviewRow[]).map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.created_at,
    customerFirstName: r.customer?.first_name ?? "",
    staffName: r.staff?.display_name ?? null,
  }));

  return (
    <EstablishmentPage
      locationId={location.id}
      locationName={location.name}
      locationAddress={location.address}
      timeZone={location.timezone}
      categories={categoriesWithServices}
      staff={staffRows ?? []}
      photos={Array.isArray(location.photos) ? (location.photos as string[]) : []}
      reviews={reviews}
    />
  );
}
