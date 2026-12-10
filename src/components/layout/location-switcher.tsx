"use client";

import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACTIVE_LOCATION_COOKIE, ALL_LOCATIONS } from "@/lib/location-constants";

const ALL_LOCATIONS_LABEL = "Todos los establecimientos";

type Location = { id: string; name: string };

export function LocationSwitcher({
  locations,
  activeLocationId,
}: {
  locations: Location[];
  activeLocationId: string;
}) {
  const router = useRouter();

  function handleChange(value: string | null) {
    if (!value) return;
    document.cookie = `${ACTIVE_LOCATION_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 365}`;
    router.refresh();
  }

  return (
    <Select
      items={{
        [ALL_LOCATIONS]: ALL_LOCATIONS_LABEL,
        ...Object.fromEntries(locations.map((l) => [l.id, l.name])),
      }}
      value={activeLocationId}
      onValueChange={handleChange}
    >
      <SelectTrigger className="w-56">
        <SelectValue placeholder="Establecimiento" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_LOCATIONS}>{ALL_LOCATIONS_LABEL}</SelectItem>
        {locations.map((location) => (
          <SelectItem key={location.id} value={location.id}>
            {location.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
