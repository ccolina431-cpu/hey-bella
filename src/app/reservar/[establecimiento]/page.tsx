import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { BookingWizard } from "./booking-wizard";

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

  const [{ data: categories }, { data: services }, { data: locationServices }] = await Promise.all([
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
  ]);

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
    <div className="mx-auto min-h-screen max-w-2xl px-6 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">{location.name}</h1>
        {location.address && <p className="text-sm text-muted-foreground">{location.address}</p>}
      </div>
      <BookingWizard
        locationId={location.id}
        locationName={location.name}
        timeZone={location.timezone}
        categories={categoriesWithServices}
      />
    </div>
  );
}
