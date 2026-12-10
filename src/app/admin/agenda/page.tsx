import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { getActiveLocationPreference, ALL_LOCATIONS } from "@/lib/location-context";
import { todayLocalDate } from "@/lib/timezone";
import { weekdayOf, WEEKDAYS } from "@/lib/weekdays";
import { AgendaGrid } from "./agenda-grid";

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: dateParam } = await searchParams;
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

  if (!location) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">Agenda</h1>
        <p className="text-sm text-muted-foreground">No hay ningún establecimiento activo configurado.</p>
      </div>
    );
  }

  const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : todayLocalDate(location.timezone);
  const weekday = weekdayOf(date);

  const dayStartUtc = new Date(`${date}T00:00:00Z`).toISOString();
  const nextDay = shiftDate(date, 1);
  const dayEndUtc = new Date(`${nextDay}T00:00:00Z`).toISOString();

  const [
    { data: staffLocations },
    { data: categories },
    { data: services },
    { data: locationServices },
    { data: staffServiceRows },
    { data: scheduleRows },
  ] = await Promise.all([
    supabase.from("staff_locations").select("staff_id").eq("location_id", location.id),
    supabase.from("service_categories").select("id, name, display_order").order("display_order"),
    supabase
      .from("services")
      .select("id, category_id, name, duration_minutes, prep_minutes, cleanup_minutes, is_active")
      .eq("is_active", true),
    supabase.from("location_services").select("service_id, price, is_active").eq("location_id", location.id),
    supabase.from("staff_services").select("staff_id, service_id"),
    supabase.from("staff_schedules").select("staff_id, start_time, end_time").eq("location_id", location.id).eq("weekday", weekday),
  ]);

  const staffIds = (staffLocations ?? []).map((r) => r.staff_id);

  const { data: staffRows } =
    staffIds.length > 0
      ? await supabase
          .from("staff")
          .select("id, display_name, calendar_color")
          .in("id", staffIds)
          .eq("is_active", true)
          .order("display_name")
      : { data: [] };

  const staff = staffRows ?? [];

  const priceByService = new Map((locationServices ?? []).filter((ls) => ls.is_active).map((ls) => [ls.service_id, ls.price]));
  const offeredServices = (services ?? [])
    .filter((s) => priceByService.has(s.id))
    .map((s) => ({ ...s, price: priceByService.get(s.id)! }));

  const staffServiceIds = new Map<string, string[]>();
  for (const row of staffServiceRows ?? []) {
    const list = staffServiceIds.get(row.staff_id) ?? [];
    list.push(row.service_id);
    staffServiceIds.set(row.staff_id, list);
  }

  let gridStartMinutes = 8 * 60;
  let gridEndMinutes = 21 * 60;
  if ((scheduleRows ?? []).length > 0) {
    const starts = (scheduleRows ?? []).map((r) => {
      const [h, m] = r.start_time.split(":").map(Number);
      return h * 60 + m;
    });
    const ends = (scheduleRows ?? []).map((r) => {
      const [h, m] = r.end_time.split(":").map(Number);
      return h * 60 + m;
    });
    gridStartMinutes = Math.min(gridStartMinutes, ...starts);
    gridEndMinutes = Math.max(gridEndMinutes, ...ends);
  }

  const { data: dayAppointmentServices } = await supabase
    .from("appointment_services")
    .select("id, appointment_id, service_id, staff_id, starts_at, ends_at, price, status")
    .gte("starts_at", dayStartUtc)
    .lt("starts_at", dayEndUtc);

  const appointmentIds = [...new Set((dayAppointmentServices ?? []).map((a) => a.appointment_id))];

  const { data: dayAppointments } =
    appointmentIds.length > 0
      ? await supabase.from("appointments").select("id, location_id, customer_id").in("id", appointmentIds)
      : { data: [] };

  const locationAppointmentIds = new Set(
    (dayAppointments ?? []).filter((a) => a.location_id === location.id).map((a) => a.id),
  );
  const appointmentById = new Map((dayAppointments ?? []).map((a) => [a.id, a]));

  const relevantAppointmentServices = (dayAppointmentServices ?? []).filter((a) =>
    locationAppointmentIds.has(a.appointment_id),
  );

  const customerIds = [
    ...new Set(relevantAppointmentServices.map((a) => appointmentById.get(a.appointment_id)?.customer_id).filter(Boolean)),
  ] as string[];

  const { data: customerRows } =
    customerIds.length > 0
      ? await supabase.from("customers").select("id, first_name, last_name").in("id", customerIds)
      : { data: [] };

  const customerNameById = new Map((customerRows ?? []).map((c) => [c.id, [c.first_name, c.last_name].filter(Boolean).join(" ")]));
  const serviceNameById = new Map((services ?? []).map((s) => [s.id, s.name]));

  const appointments = relevantAppointmentServices.map((a) => {
    const appointment = appointmentById.get(a.appointment_id);
    return {
      appointmentServiceId: a.id,
      appointmentId: a.appointment_id,
      staffId: a.staff_id,
      serviceId: a.service_id,
      serviceName: serviceNameById.get(a.service_id) ?? "Servicio",
      customerName: appointment ? (customerNameById.get(appointment.customer_id) ?? "Clienta") : "Clienta",
      startsAt: a.starts_at,
      endsAt: a.ends_at,
      status: a.status,
      price: a.price,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Agenda</h1>
          <p className="text-sm text-muted-foreground">{location.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon-sm" nativeButton={false} render={<Link href={`/admin/agenda?date=${shiftDate(date, -1)}`} />}>
            <ChevronLeft className="size-4" />
          </Button>
          <div className="w-44 text-center text-sm font-medium capitalize">
            {WEEKDAYS[weekday].label}, {new Date(`${date}T00:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "long", timeZone: "UTC" })}
          </div>
          <Button variant="outline" size="icon-sm" nativeButton={false} render={<Link href={`/admin/agenda?date=${shiftDate(date, 1)}`} />}>
            <ChevronRight className="size-4" />
          </Button>
          {date !== todayLocalDate(location.timezone) && (
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/admin/agenda" />}>
              Hoy
            </Button>
          )}
        </div>
      </div>

      {staff.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Este establecimiento todavía no tiene trabajadoras asignadas. Añádelas desde el módulo Equipo.
        </p>
      ) : (
        <AgendaGrid
          locationId={location.id}
          timeZone={location.timezone}
          date={date}
          gridStartMinutes={gridStartMinutes}
          gridEndMinutes={gridEndMinutes}
          staff={staff.map((s) => ({ id: s.id, displayName: s.display_name, calendarColor: s.calendar_color }))}
          appointments={appointments}
          services={offeredServices.map((s) => ({
            id: s.id,
            name: s.name,
            categoryId: s.category_id,
            durationMinutes: s.duration_minutes,
            prepMinutes: s.prep_minutes,
            cleanupMinutes: s.cleanup_minutes,
            price: s.price,
          }))}
          categories={(categories ?? []).map((c) => ({ id: c.id, name: c.name }))}
          staffServiceIds={Object.fromEntries(staffServiceIds)}
        />
      )}
    </div>
  );
}
