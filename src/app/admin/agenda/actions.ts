"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { localToUtcIso } from "@/lib/timezone";
import { appointmentSchema, moveAppointmentSchema } from "@/lib/validations/appointment";

export type ActionResult = { ok: true } | { ok: false; error: string };

const EXCLUSION_VIOLATION = "23P01";

async function hasConflict(
  staffId: string,
  startsAt: string,
  endsAt: string,
  excludeAppointmentServiceId?: string,
): Promise<boolean> {
  const supabase = await createClient();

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

  if ((absences ?? []).length > 0) return true;
  const conflicting = (bookings ?? []).filter((b) => b.id !== excludeAppointmentServiceId);
  return conflicting.length > 0;
}

export async function createAppointment(values: unknown): Promise<ActionResult> {
  const parsed = appointmentSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;

  const supabase = await createClient();

  const [{ data: location }, { data: service }, { data: locationService }] = await Promise.all([
    supabase.from("locations").select("timezone").eq("id", data.location_id).single(),
    supabase
      .from("services")
      .select("duration_minutes, prep_minutes, cleanup_minutes, is_active")
      .eq("id", data.service_id)
      .single(),
    supabase
      .from("location_services")
      .select("price, vat_rate, is_active")
      .eq("location_id", data.location_id)
      .eq("service_id", data.service_id)
      .maybeSingle(),
  ]);

  if (!location) return { ok: false, error: "Establecimiento no encontrado." };
  if (!service || !service.is_active) return { ok: false, error: "Servicio no encontrado o inactivo." };
  if (!locationService || !locationService.is_active) {
    return { ok: false, error: "Este servicio no está disponible en este establecimiento." };
  }

  const startsAt = localToUtcIso(`${data.date}T${data.time}`, location.timezone);
  const blockMinutes = service.duration_minutes + service.prep_minutes + service.cleanup_minutes;
  const endsAt = new Date(new Date(startsAt).getTime() + blockMinutes * 60000).toISOString();

  if (await hasConflict(data.staff_id, startsAt, endsAt)) {
    return { ok: false, error: "Ese horario ya no está disponible para esta trabajadora." };
  }

  const { data: appointment, error: appointmentError } = await supabase
    .from("appointments")
    .insert({ location_id: data.location_id, customer_id: data.customer_id, status: "confirmed", source: "admin" })
    .select("id")
    .single();

  if (appointmentError || !appointment) {
    return { ok: false, error: appointmentError?.message ?? "No se pudo crear la cita." };
  }

  const { error: serviceError } = await supabase.from("appointment_services").insert({
    appointment_id: appointment.id,
    service_id: data.service_id,
    staff_id: data.staff_id,
    starts_at: startsAt,
    ends_at: endsAt,
    price: locationService.price,
    vat_rate: locationService.vat_rate,
    duration_minutes: service.duration_minutes,
    status: "confirmed",
  });

  if (serviceError) {
    await supabase.from("appointments").delete().eq("id", appointment.id);
    if (serviceError.code === EXCLUSION_VIOLATION) {
      return { ok: false, error: "Ese horario ya no está disponible para esta trabajadora." };
    }
    return { ok: false, error: serviceError.message };
  }

  revalidatePath("/admin/agenda");
  return { ok: true };
}

export async function moveAppointment(appointmentServiceId: string, values: unknown): Promise<ActionResult> {
  const parsed = moveAppointmentSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;

  const supabase = await createClient();

  const { data: current } = await supabase
    .from("appointment_services")
    .select("service_id, appointment_id")
    .eq("id", appointmentServiceId)
    .single();
  if (!current) return { ok: false, error: "Cita no encontrada." };

  const [{ data: appointment }, { data: service }] = await Promise.all([
    supabase.from("appointments").select("location_id").eq("id", current.appointment_id).single(),
    supabase
      .from("services")
      .select("duration_minutes, prep_minutes, cleanup_minutes")
      .eq("id", current.service_id)
      .single(),
  ]);
  if (!appointment || !service) return { ok: false, error: "Cita no encontrada." };

  const { data: location } = await supabase
    .from("locations")
    .select("timezone")
    .eq("id", appointment.location_id)
    .single();
  if (!location) return { ok: false, error: "Establecimiento no encontrado." };

  const startsAt = localToUtcIso(`${data.date}T${data.time}`, location.timezone);
  const blockMinutes = service.duration_minutes + service.prep_minutes + service.cleanup_minutes;
  const endsAt = new Date(new Date(startsAt).getTime() + blockMinutes * 60000).toISOString();

  if (await hasConflict(data.staff_id, startsAt, endsAt, appointmentServiceId)) {
    return { ok: false, error: "Ese horario ya no está disponible para esta trabajadora." };
  }

  const { error } = await supabase
    .from("appointment_services")
    .update({ staff_id: data.staff_id, starts_at: startsAt, ends_at: endsAt })
    .eq("id", appointmentServiceId);

  if (error) {
    if (error.code === EXCLUSION_VIOLATION) {
      return { ok: false, error: "Ese horario ya no está disponible para esta trabajadora." };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/agenda");
  return { ok: true };
}

export async function cancelAppointment(appointmentId: string, reason?: string): Promise<ActionResult> {
  const supabase = await createClient();

  const [{ error: appointmentError }, { error: serviceError }] = await Promise.all([
    supabase
      .from("appointments")
      .update({ status: "cancelled", cancelled_at: new Date().toISOString(), cancel_reason: reason ?? null })
      .eq("id", appointmentId),
    supabase.from("appointment_services").update({ status: "cancelled" }).eq("appointment_id", appointmentId),
  ]);

  if (appointmentError) return { ok: false, error: appointmentError.message };
  if (serviceError) return { ok: false, error: serviceError.message };

  revalidatePath("/admin/agenda");
  return { ok: true };
}

export async function searchCustomers(query: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("search_customers", { search_term: query.trim() || null, max_rows: 20 });
  return data ?? [];
}
