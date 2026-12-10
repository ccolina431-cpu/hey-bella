import Link from "next/link";
import { CalendarDays, ShoppingCart, Wallet, UserPlus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { createClient } from "@/lib/supabase/server";
import { getActiveLocationPreference, ALL_LOCATIONS } from "@/lib/location-context";
import { todayLocalDate } from "@/lib/timezone";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  checked_in: "En recepción",
  in_progress: "En curso",
  completed: "Completada",
  cancelled: "Cancelada",
  no_show: "No presentada",
};

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
}

async function loadDashboard() {
  const supabase = await createClient();
  const activeLocationPreference = await getActiveLocationPreference();

  const { data: locations } = await supabase
    .from("locations")
    .select("id, name, timezone")
    .eq("is_active", true)
    .order("display_order");

  const location =
    (activeLocationPreference !== ALL_LOCATIONS
      ? (locations ?? []).find((l) => l.id === activeLocationPreference)
      : null) ?? (locations ?? [])[0];

  if (!location) return { location: null as null };

  const today = todayLocalDate(location.timezone);
  const dayStartUtc = new Date(`${today}T00:00:00Z`).toISOString();
  const dayEndUtc = new Date(`${shiftDate(today, 1)}T00:00:00Z`).toISOString();
  const monthStartUtc = new Date(`${today.slice(0, 7)}-01T00:00:00Z`).toISOString();

  const [
    { data: todayAppointmentServices },
    { data: completedSalesToday },
    { data: register },
    { count: newCustomersThisMonth },
  ] = await Promise.all([
    supabase
      .from("appointment_services")
      .select("id, appointment_id, service_id, staff_id, starts_at, status")
      .gte("starts_at", dayStartUtc)
      .lt("starts_at", dayEndUtc)
      .neq("status", "cancelled")
      .order("starts_at", { ascending: true }),
    supabase
      .from("sales")
      .select("total")
      .eq("location_id", location.id)
      .eq("status", "completed")
      .gte("closed_at", dayStartUtc)
      .lt("closed_at", dayEndUtc),
    supabase.from("cash_registers").select("id").eq("location_id", location.id).maybeSingle(),
    supabase
      .from("customers")
      .select("id", { count: "exact", head: true })
      .is("deleted_at", null)
      .gte("registered_at", monthStartUtc),
  ]);

  const appointmentIds = [...new Set((todayAppointmentServices ?? []).map((a) => a.appointment_id))];
  const { data: todayAppointments } =
    appointmentIds.length > 0
      ? await supabase.from("appointments").select("id, location_id, customer_id").in("id", appointmentIds)
      : { data: [] };

  const locationAppointmentIds = new Set(
    (todayAppointments ?? []).filter((a) => a.location_id === location.id).map((a) => a.id),
  );
  const appointmentById = new Map((todayAppointments ?? []).map((a) => [a.id, a]));

  const locationServicesToday = (todayAppointmentServices ?? []).filter((a) =>
    locationAppointmentIds.has(a.appointment_id),
  );

  const staffIds = [...new Set(locationServicesToday.map((a) => a.staff_id))];
  const serviceIds = [...new Set(locationServicesToday.map((a) => a.service_id))];
  const customerIds = [
    ...new Set(locationServicesToday.map((a) => appointmentById.get(a.appointment_id)?.customer_id).filter(Boolean)),
  ] as string[];

  const [{ data: staffRows }, { data: serviceRows }, { data: customerRows }] = await Promise.all([
    staffIds.length > 0 ? supabase.from("staff").select("id, display_name, calendar_color").in("id", staffIds) : Promise.resolve({ data: [] }),
    serviceIds.length > 0 ? supabase.from("services").select("id, name").in("id", serviceIds) : Promise.resolve({ data: [] }),
    customerIds.length > 0 ? supabase.from("customers").select("id, first_name, last_name").in("id", customerIds) : Promise.resolve({ data: [] }),
  ]);

  const staffById = new Map((staffRows ?? []).map((s) => [s.id, s]));
  const serviceNameById = new Map((serviceRows ?? []).map((s) => [s.id, s.name]));
  const customerNameById = new Map(
    (customerRows ?? []).map((c) => [c.id, [c.first_name, c.last_name].filter(Boolean).join(" ")]),
  );

  const now = new Date();
  const upcoming = locationServicesToday
    .filter((a) => new Date(a.starts_at) >= now)
    .slice(0, 6)
    .map((a) => {
      const appointment = appointmentById.get(a.appointment_id);
      return {
        id: a.id,
        startsAt: a.starts_at,
        status: a.status,
        serviceName: serviceNameById.get(a.service_id) ?? "Servicio",
        staff: staffById.get(a.staff_id) ?? null,
        customerName: appointment ? (customerNameById.get(appointment.customer_id) ?? "Clienta") : "Clienta",
      };
    });

  let cashOpen = false;
  let expectedCash = 0;
  if (register) {
    const { data: session } = await supabase
      .from("cash_sessions")
      .select("id, opening_balance")
      .eq("cash_register_id", register.id)
      .eq("status", "open")
      .maybeSingle();

    if (session) {
      cashOpen = true;
      const { data: movements } = await supabase
        .from("cash_movements")
        .select("type, method, amount")
        .eq("cash_session_id", session.id);
      const cashMovements = (movements ?? []).filter((m) => m.method === "cash");
      const income = cashMovements
        .filter((m) => m.type === "income" || m.type === "sale_payment")
        .reduce((s, m) => s + m.amount, 0);
      const outflow = cashMovements
        .filter((m) => m.type === "expense" || m.type === "withdrawal")
        .reduce((s, m) => s + m.amount, 0);
      expectedCash = round2(session.opening_balance + income - outflow);
    }
  }

  return {
    location,
    appointmentsToday: locationServicesToday.length,
    salesToday: round2((completedSalesToday ?? []).reduce((s, sale) => s + sale.total, 0)),
    hasCashRegister: Boolean(register),
    cashOpen,
    expectedCash,
    newCustomersThisMonth: newCustomersThisMonth ?? 0,
    upcoming,
  };
}

export default async function DashboardPage() {
  let data: Awaited<ReturnType<typeof loadDashboard>> | null = null;
  let connectionError: string | null = null;

  try {
    data = await loadDashboard();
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
      ) : !data?.location ? (
        <p className="text-sm text-muted-foreground">No hay ningún establecimiento activo configurado.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Citas de hoy</CardTitle>
                <CalendarDays className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tabular-nums">{data.appointmentsToday}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Ventas de hoy</CardTitle>
                <ShoppingCart className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tabular-nums">{data.salesToday.toFixed(2)}€</p>
              </CardContent>
            </Card>
            <Link href="/admin/caja" className="block">
              <Card className="h-full transition-colors hover:bg-muted/40">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Caja</CardTitle>
                  <Wallet className="size-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  {!data.hasCashRegister ? (
                    <p className="text-sm text-muted-foreground">Sin caja configurada</p>
                  ) : data.cashOpen ? (
                    <p className="text-3xl font-semibold tabular-nums">{data.expectedCash.toFixed(2)}€</p>
                  ) : (
                    <p className="text-lg font-semibold text-muted-foreground">Cerrada</p>
                  )}
                </CardContent>
              </Card>
            </Link>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Clientas nuevas (mes)</CardTitle>
                <UserPlus className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tabular-nums">{data.newCustomersThisMonth}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Próximas citas de hoy</CardTitle>
            </CardHeader>
            <CardContent>
              {data.upcoming.length === 0 ? (
                <p className="text-sm text-muted-foreground">No quedan citas pendientes para hoy.</p>
              ) : (
                <div className="space-y-1">
                  {data.upcoming.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 rounded-lg px-2 py-2.5 hover:bg-muted/40"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-12 shrink-0 text-sm font-medium tabular-nums text-muted-foreground">
                          {formatTime(item.startsAt)}
                        </span>
                        <span
                          className="flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                          style={{ backgroundColor: item.staff?.calendar_color ?? "var(--muted-foreground)" }}
                        >
                          {item.staff ? initials(item.staff.display_name) : "?"}
                        </span>
                        <div>
                          <p className="text-sm font-medium">{item.customerName}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.serviceName} · {item.staff?.display_name ?? "Sin asignar"}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline">{STATUS_LABELS[item.status] ?? item.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
