import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { localToUtcIso } from "@/lib/timezone";
import { weekdayOf } from "@/lib/weekdays";
import { computeAvailableSlots, type ScheduleWindow, type StaffAbsence, type StaffBooking } from "@/lib/availability";

const SLOT_STEP_MINUTES = 15;

const querySchema = z.object({
  location_id: z.string().uuid(),
  service_id: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  staff_id: z.string().uuid().optional(),
});

function nextDateStr(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "Parámetros inválidos.", details: parsed.error.flatten() }, { status: 400 });
  }
  const { location_id, service_id, date, staff_id } = parsed.data;

  const supabase = createServiceRoleClient();

  const [{ data: location }, { data: service }, { data: locationService }] = await Promise.all([
    supabase.from("locations").select("id, timezone").eq("id", location_id).single(),
    supabase
      .from("services")
      .select("id, duration_minutes, prep_minutes, cleanup_minutes, is_active")
      .eq("id", service_id)
      .single(),
    supabase
      .from("location_services")
      .select("is_active")
      .eq("location_id", location_id)
      .eq("service_id", service_id)
      .maybeSingle(),
  ]);

  if (!location) return NextResponse.json({ error: "Establecimiento no encontrado." }, { status: 404 });
  if (!service) return NextResponse.json({ error: "Servicio no encontrado." }, { status: 404 });
  if (!service.is_active || !locationService?.is_active) {
    return NextResponse.json({ slots: [] });
  }

  const timeZone = location.timezone;
  const blockMinutes = service.duration_minutes + service.prep_minutes + service.cleanup_minutes;
  const weekday = weekdayOf(date);
  const dayStartUtc = localToUtcIso(`${date}T00:00`, timeZone);
  const dayEndUtc = localToUtcIso(`${nextDateStr(date)}T00:00`, timeZone);

  const [{ data: staffAtLocation }, { data: staffForService }] = await Promise.all([
    supabase.from("staff_locations").select("staff_id").eq("location_id", location_id),
    supabase.from("staff_services").select("staff_id").eq("service_id", service_id),
  ]);

  const staffAtLocationIds = new Set((staffAtLocation ?? []).map((r) => r.staff_id));
  let eligibleStaffIds = (staffForService ?? [])
    .map((r) => r.staff_id)
    .filter((id) => staffAtLocationIds.has(id));
  if (staff_id) eligibleStaffIds = eligibleStaffIds.filter((id) => id === staff_id);

  if (eligibleStaffIds.length === 0) return NextResponse.json({ slots: [] });

  const [{ data: staffRows }, { data: scheduleRows }, { data: absenceRows }, { data: bookingRows }, { data: serviceResourceRows }] =
    await Promise.all([
      supabase
        .from("staff")
        .select("id, display_name, is_active")
        .in("id", eligibleStaffIds)
        .eq("is_active", true),
      supabase
        .from("staff_schedules")
        .select("staff_id, start_time, end_time")
        .in("staff_id", eligibleStaffIds)
        .eq("location_id", location_id)
        .eq("weekday", weekday)
        .lte("effective_from", date)
        .or(`effective_to.is.null,effective_to.gte.${date}`),
      supabase
        .from("staff_absences")
        .select("staff_id, starts_at, ends_at")
        .in("staff_id", eligibleStaffIds)
        .lt("starts_at", dayEndUtc)
        .gt("ends_at", dayStartUtc)
        .or(`location_id.is.null,location_id.eq.${location_id}`),
      supabase
        .from("appointment_services")
        .select("staff_id, starts_at, ends_at")
        .in("staff_id", eligibleStaffIds)
        .neq("status", "cancelled")
        .lt("starts_at", dayEndUtc)
        .gt("ends_at", dayStartUtc),
      supabase.from("service_resources").select("resource_id").eq("service_id", service_id),
    ]);

  const activeStaffIds = new Set((staffRows ?? []).map((s) => s.id));
  const staff = (staffRows ?? []).map((s) => ({ staffId: s.id, displayName: s.display_name }));

  const schedules: ScheduleWindow[] = (scheduleRows ?? [])
    .filter((r) => activeStaffIds.has(r.staff_id))
    .map((r) => ({ staffId: r.staff_id, startTime: r.start_time, endTime: r.end_time }));

  const absences: StaffAbsence[] = (absenceRows ?? []).map((r) => ({
    staffId: r.staff_id,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
  }));

  const bookings: StaffBooking[] = (bookingRows ?? []).map((r) => ({
    staffId: r.staff_id,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
  }));

  const requiredResourceIds = (serviceResourceRows ?? []).map((r) => r.resource_id);

  // Las reservas de recursos solo se consultan si el servicio requiere alguno; hoy
  // ningún servicio tiene recursos configurados (gestión de recursos pendiente, ver
  // PROGRESS.md), así que esta rama no se ejecuta todavía con datos reales.
  const resourceBookings =
    requiredResourceIds.length === 0
      ? []
      : (
          await supabase
            .from("appointment_allocations")
            .select("resource_id, starts_at, ends_at")
            .in("resource_id", requiredResourceIds)
            .lt("starts_at", dayEndUtc)
            .gt("ends_at", dayStartUtc)
        ).data?.map((r) => ({ resourceId: r.resource_id, startsAt: r.starts_at, endsAt: r.ends_at })) ?? [];

  const slots = computeAvailableSlots({
    date,
    timeZone,
    blockMinutes,
    slotStepMinutes: SLOT_STEP_MINUTES,
    staff,
    schedules,
    absences,
    bookings,
    requiredResourceIds,
    resourceBookings,
  });

  return NextResponse.json({ slots, staff });
}
