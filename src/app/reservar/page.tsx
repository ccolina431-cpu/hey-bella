import Link from "next/link";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export default async function ReservarIndexPage() {
  const supabase = await createClient();
  const { data: locations } = await supabase
    .from("locations")
    .select("slug, name, address")
    .eq("is_active", true)
    .order("display_order");

  const active = locations ?? [];

  if (active.length === 1) {
    redirect(`/reservar/${active[0].slug}`);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col gap-6 px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Reservar cita</h1>
      {active.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay ningún establecimiento disponible ahora mismo.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {active.map((location) => (
            <Link
              key={location.slug}
              href={`/reservar/${location.slug}`}
              className="rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/40"
            >
              <p className="font-medium">{location.name}</p>
              {location.address && <p className="text-sm text-muted-foreground">{location.address}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
