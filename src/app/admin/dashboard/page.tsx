import { CalendarDays } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { createClient } from "@/lib/supabase/server";
import { getActiveLocationPreference, ALL_LOCATIONS } from "@/lib/location-context";

async function loadTodayKpis() {
  const supabase = await createClient();
  const activeLocation = await getActiveLocationPreference();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  let appointmentsQuery = supabase
    .from("appointments")
    .select("id", { count: "exact", head: true })
    .gte("created_at", todayStart.toISOString())
    .lte("created_at", todayEnd.toISOString());

  if (activeLocation !== ALL_LOCATIONS) {
    appointmentsQuery = appointmentsQuery.eq("location_id", activeLocation);
  }

  const { count: appointmentsToday, error } = await appointmentsQuery;
  if (error) throw error;

  return { appointmentsToday: appointmentsToday ?? 0 };
}

export default async function DashboardPage() {
  let kpis: Awaited<ReturnType<typeof loadTodayKpis>> | null = null;
  let connectionError: string | null = null;

  try {
    kpis = await loadTodayKpis();
  } catch (error) {
    connectionError = error instanceof Error ? error.message : "Error desconocido de conexión.";
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Inicio</h1>
        <p className="text-sm text-muted-foreground">Resumen de la actividad de hoy.</p>
      </div>

      {connectionError ? (
        <Alert variant="destructive">
          <AlertTitle>No se pudo conectar con la base de datos</AlertTitle>
          <AlertDescription>
            Aún no hay un proyecto Supabase enlazado (o las variables de entorno no están configuradas). Este
            panel mostrará aquí los indicadores reales en cuanto la base de datos esté disponible — ver{" "}
            PROGRESS.md.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Citas de hoy</CardTitle>
              <CalendarDays className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums">{kpis?.appointmentsToday}</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
