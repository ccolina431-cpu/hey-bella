import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { PhotoManager } from "./photo-manager";

export default async function EstablecimientosPage() {
  const supabase = await createClient();
  const { data: locations } = await supabase
    .from("locations")
    .select("id, name, address, photos")
    .order("display_order");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Establecimientos</h1>
        <p className="text-sm text-muted-foreground">
          Fotos de cada local, mostradas en el portal público de reservas.
        </p>
      </div>

      <div className="space-y-4">
        {(locations ?? []).map((location) => (
          <Card key={location.id}>
            <CardHeader>
              <CardTitle>{location.name}</CardTitle>
              {location.address && <p className="text-sm text-muted-foreground">{location.address}</p>}
            </CardHeader>
            <CardContent>
              <PhotoManager
                locationId={location.id}
                photos={Array.isArray(location.photos) ? (location.photos as string[]) : []}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
