import { NextRequest, NextResponse } from "next/server";

import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { localToUtcIso } from "@/lib/timezone";
import { checkRateLimit } from "@/lib/rate-limit";
import { normalizePhone, phoneMatchSuffix } from "@/lib/phone";
import { publicBookingSchema } from "@/lib/validations/public-booking";

const EXCLUSION_VIOLATION = "23P01";
const MIN_FORM_SECONDS = 3;

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(`reservas:${ip}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Demasiados intentos. Inténtalo de nuevo en unos minutos." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = publicBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos no válidos." }, { status: 400 });
  }
  const data = parsed.data;

  if (data.website) {
    // Honeypot relleno: lo tratamos como spam y respondemos igual que un
    // envío correcto, sin crear nada, para no delatar la protección.
    return NextResponse.json({ ok: true, appointment: null });
  }
  if (Date.now() - data.rendered_at < MIN_FORM_SECONDS * 1000) {
    return NextResponse.json({ error: "No se pudo procesar la solicitud. Inténtalo de nuevo." }, { status: 400 });
  }

  const supabase = createServiceRoleClient();

  const [{ data: location }, { data: service }, { data: locationService }] = await Promise.all([
    supabase.from("locations").select("id, name, timezone, is_active").eq("id", data.location_id).single(),
    supabase
      .from("services")
      .select("id, name, duration_minutes, prep_minutes, cleanup_minutes, is_active")
      .eq("id", data.service_id)
      .single(),
    supabase
      .from("location_services")
      .select("price, vat_rate, is_active")
      .eq("location_id", data.location_id)
      .eq("service_id", data.service_id)
      .maybeSingle(),
  ]);

  if (!location || !location.is_active) {
    return NextResponse.json({ error: "Establecimiento no disponible." }, { status: 404 });
  }
  if (!service || !service.is_active) {
    return NextResponse.json({ error: "Servicio no disponible." }, { status: 404 });
  }
  if (!locationService || !locationService.is_active) {
    return NextResponse.json({ error: "Este servicio no está disponible en este establecimiento." }, { status: 404 });
  }

  const startsAt = localToUtcIso(`${data.date}T${data.time}`, location.timezone);
  if (new Date(startsAt).getTime() <= Date.now()) {
    return NextResponse.json({ error: "No se puede reservar una hora que ya ha pasado." }, { status: 400 });
  }
  const blockMinutes = service.duration_minutes + service.prep_minutes + service.cleanup_minutes;
  const endsAt = new Date(new Date(startsAt).getTime() + blockMinutes * 60000).toISOString();

  const [{ data: staffAtLocation }, { data: staffForService }] = await Promise.all([
    supabase.from("staff_locations").select("staff_id").eq("location_id", data.location_id),
    supabase.from("staff_services").select("staff_id").eq("service_id", data.service_id),
  ]);
  const staffAtLocationIds = new Set((staffAtLocation ?? []).map((r) => r.staff_id));
  let eligibleStaffIds = (staffForService ?? [])
    .map((r) => r.staff_id)
    .filter((id) => staffAtLocationIds.has(id));

  if (data.staff_id) {
    if (!eligibleStaffIds.includes(data.staff_id)) {
      return NextResponse.json({ error: "Esta profesional no ofrece este servicio." }, { status: 400 });
    }
    eligibleStaffIds = [data.staff_id];
  }
  if (eligibleStaffIds.length === 0) {
    return NextResponse.json({ error: "No hay profesionales disponibles para este servicio." }, { status: 404 });
  }

  let chosenStaffId: string | null = null;
  for (const staffId of eligibleStaffIds) {
    const [{ data: absences }, { data: bookings }] = await Promise.all([
      supabase
        .from("staff_absences")
        .select("id")
        .eq("staff_id", staffId)
        .lt("starts_at", endsAt)
        .gt("ends_at", startsAt),
      supabase
        .from("appointment_services")
        .select("id")
        .eq("staff_id", staffId)
        .neq("status", "cancelled")
        .lt("starts_at", endsAt)
        .gt("ends_at", startsAt),
    ]);
    if ((absences ?? []).length === 0 && (bookings ?? []).length === 0) {
      chosenStaffId = staffId;
      break;
    }
  }
  if (!chosenStaffId) {
    return NextResponse.json({ error: "Ese horario ya no está disponible. Elige otro." }, { status: 409 });
  }

  const normalizedPhone = normalizePhone(data.customer.phone);
  const phoneSuffix = phoneMatchSuffix(data.customer.phone);
  const existingCustomerQuery = supabase.from("customers").select("id").is("deleted_at", null).limit(1);
  const { data: existingCustomers } = await (phoneSuffix
    ? existingCustomerQuery.like("phone", `%${phoneSuffix}`)
    : existingCustomerQuery.eq("phone", normalizedPhone));

  let customerId = existingCustomers?.[0]?.id ?? null;
  if (!customerId) {
    const { data: createdCustomer, error: customerError } = await supabase
      .from("customers")
      .insert({
        first_name: data.customer.first_name,
        last_name: data.customer.last_name || null,
        phone: normalizedPhone,
        email: data.customer.email || null,
        home_location_id: data.location_id,
      })
      .select("id")
      .single();
    if (customerError || !createdCustomer) {
      return NextResponse.json({ error: "No se pudo registrar la clienta." }, { status: 500 });
    }
    customerId = createdCustomer.id;
  }

  const { data: appointment, error: appointmentError } = await supabase
    .from("appointments")
    .insert({
      location_id: data.location_id,
      customer_id: customerId,
      status: "pending",
      source: "online",
      notes: data.customer.notes || null,
    })
    .select("id")
    .single();

  if (appointmentError || !appointment) {
    return NextResponse.json({ error: "No se pudo crear la reserva." }, { status: 500 });
  }

  const { error: serviceError } = await supabase.from("appointment_services").insert({
    appointment_id: appointment.id,
    service_id: data.service_id,
    staff_id: chosenStaffId,
    starts_at: startsAt,
    ends_at: endsAt,
    price: locationService.price,
    vat_rate: locationService.vat_rate,
    duration_minutes: service.duration_minutes,
    status: "pending",
  });

  if (serviceError) {
    await supabase.from("appointments").delete().eq("id", appointment.id);
    if (serviceError.code === EXCLUSION_VIOLATION) {
      return NextResponse.json({ error: "Ese horario ya no está disponible. Elige otro." }, { status: 409 });
    }
    return NextResponse.json({ error: "No se pudo crear la reserva." }, { status: 500 });
  }

  const { data: staffRow } = await supabase.from("staff").select("display_name").eq("id", chosenStaffId).single();

  return NextResponse.json({
    ok: true,
    appointment: {
      id: appointment.id,
      locationName: location.name,
      serviceName: service.name,
      staffName: staffRow?.display_name ?? "Profesional asignada",
      startsAt,
      endsAt,
    },
  });
}
