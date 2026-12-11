"use client";

import { useState } from "react";
import Image from "next/image";
import { MapPin, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { locationPhotoPublicUrl } from "@/lib/storage";
import { BookingWizard } from "./booking-wizard";

export type ServiceOption = {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  price: number;
};

type CategoryWithServices = {
  id: string;
  name: string;
  services: ServiceOption[];
};

type StaffMember = {
  id: string;
  display_name: string;
  calendar_color: string;
};

export type Review = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  customerFirstName: string;
  staffName: string | null;
};

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (days < 1) return "hoy";
  if (days === 1) return "hace 1 día";
  if (days < 30) return `hace ${days} días`;
  const months = Math.floor(days / 30);
  if (months < 12) return `hace ${months} ${months === 1 ? "mes" : "meses"}`;
  const years = Math.floor(months / 12);
  return `hace ${years} ${years === 1 ? "año" : "años"}`;
}

function StarRating({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={cn("size-3.5", n <= value ? "fill-primary text-primary" : "text-muted-foreground")} />
      ))}
    </div>
  );
}

export function EstablishmentPage({
  locationId,
  locationName,
  locationAddress,
  timeZone,
  categories,
  staff,
  photos,
  reviews,
}: {
  locationId: string;
  locationName: string;
  locationAddress: string | null;
  timeZone: string;
  categories: CategoryWithServices[];
  staff: StaffMember[];
  photos: string[];
  reviews: Review[];
}) {
  const [tab, setTab] = useState<"servicios" | "equipo" | "resenas">("servicios");
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(categories[0]?.id ?? null);
  const [selectedService, setSelectedService] = useState<ServiceOption | null>(null);

  const avgRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : null;

  if (selectedService) {
    return (
      <div className="mx-auto min-h-screen max-w-4xl px-6 py-10">
        <BookingWizard
          locationId={locationId}
          locationName={locationName}
          locationAddress={locationAddress}
          timeZone={timeZone}
          service={selectedService}
          onExit={() => setSelectedService(null)}
        />
      </div>
    );
  }

  const activeCategory = categories.find((c) => c.id === activeCategoryId) ?? categories[0];

  return (
    <div className="mx-auto min-h-screen max-w-4xl px-6 py-10">
      {photos.length > 0 && (
        <div className="mb-6 grid h-64 grid-cols-3 grid-rows-2 gap-2 overflow-hidden rounded-xl sm:h-80">
          <div className={cn("relative row-span-2", photos.length > 1 ? "col-span-2" : "col-span-3")}>
            <Image src={locationPhotoPublicUrl(photos[0])} alt={locationName} fill className="object-cover" unoptimized />
          </div>
          {photos.slice(1, 3).map((path) => (
            <div key={path} className="relative hidden sm:block">
              <Image src={locationPhotoPublicUrl(path)} alt={locationName} fill className="object-cover" unoptimized />
            </div>
          ))}
        </div>
      )}

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">{locationName}</h1>
        {avgRating !== null && (
          <button
            type="button"
            onClick={() => setTab("resenas")}
            className="mt-1 flex items-center gap-1.5 text-sm hover:underline"
          >
            <Star className="size-4 fill-primary text-primary" />
            <span className="font-medium">{avgRating.toFixed(1)}</span>
            <span className="text-muted-foreground">
              ({reviews.length} {reviews.length === 1 ? "reseña" : "reseñas"})
            </span>
          </button>
        )}
        {locationAddress && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4 shrink-0" />
            {locationAddress}
          </p>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0">
          <div className="mb-6 flex gap-1 border-b border-border">
            <button
              type="button"
              onClick={() => setTab("servicios")}
              className={cn(
                "border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                tab === "servicios"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              Servicios
            </button>
            <button
              type="button"
              onClick={() => setTab("equipo")}
              className={cn(
                "border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                tab === "equipo"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              Equipo
            </button>
            <button
              type="button"
              onClick={() => setTab("resenas")}
              className={cn(
                "border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                tab === "resenas"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              Reseñas
            </button>
          </div>

          {tab === "servicios" &&
            (categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay servicios disponibles para reservar ahora mismo.</p>
            ) : (
              <div className="space-y-6">
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveCategoryId(c.id)}
                      className={cn(
                        "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                        activeCategory?.id === c.id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card hover:bg-muted/40",
                      )}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {activeCategory?.services.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4"
                    >
                      <div>
                        <p className="font-medium">{s.name}</p>
                        <p className="text-sm text-muted-foreground">{formatDuration(s.durationMinutes)}</p>
                        {s.description && <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>}
                        <p className="mt-1 font-medium tabular-nums">{s.price.toFixed(2)}€</p>
                      </div>
                      <Button variant="outline" onClick={() => setSelectedService(s)}>
                        Reservar
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ))}

          {tab === "equipo" &&
            (staff.length === 0 ? (
              <p className="text-sm text-muted-foreground">Equipo no disponible todavía.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {staff.map((member) => (
                  <div key={member.id} className="flex flex-col items-center gap-2 text-center">
                    <span
                      className="flex size-16 items-center justify-center rounded-full text-lg font-semibold text-white"
                      style={{ backgroundColor: member.calendar_color }}
                    >
                      {initials(member.display_name)}
                    </span>
                    <p className="text-sm font-medium">{member.display_name}</p>
                  </div>
                ))}
              </div>
            ))}

          {tab === "resenas" &&
            (reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">Todavía no hay reseñas para este establecimiento.</p>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{r.customerFirstName || "Clienta"}</p>
                      <span className="text-xs text-muted-foreground">{formatRelativeTime(r.createdAt)}</span>
                    </div>
                    <div className="mt-1">
                      <StarRating value={r.rating} />
                    </div>
                    {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
                    {r.staffName && <p className="mt-2 text-xs text-muted-foreground">con {r.staffName}</p>}
                  </div>
                ))}
              </div>
            ))}
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-10 space-y-4 rounded-xl border border-border bg-card p-5">
            <div>
              <p className="font-semibold">{locationName}</p>
              {avgRating !== null && (
                <p className="mt-1 flex items-center gap-1 text-sm">
                  <Star className="size-3.5 fill-primary text-primary" />
                  {avgRating.toFixed(1)} ({reviews.length})
                </p>
              )}
              {locationAddress && <p className="mt-1 text-sm text-muted-foreground">{locationAddress}</p>}
            </div>
            <Button className="w-full" onClick={() => setTab("servicios")}>
              Reservar ahora
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
