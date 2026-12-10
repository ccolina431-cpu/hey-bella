"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { staffSchema } from "@/lib/validations/staff";
import { staffScheduleSchema } from "@/lib/validations/staff-schedule";
import { staffAbsenceSchema } from "@/lib/validations/staff-absence";
import { localToUtcIso } from "@/lib/timezone";

export type ActionResult = { ok: true } | { ok: false; error: string };

function blankToNull(value: string | undefined): string | null {
  return value && value.length > 0 ? value : null;
}

export async function createStaff(values: unknown): Promise<ActionResult> {
  const parsed = staffSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from("staff")
    .insert({
      display_name: data.display_name,
      position: blankToNull(data.position),
      phone: blankToNull(data.phone),
      email: blankToNull(data.email),
      hire_date: blankToNull(data.hire_date),
      calendar_color: data.calendar_color,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? "No se pudo crear la trabajadora." };
  }

  const { error: locError } = await supabase
    .from("staff_locations")
    .insert(data.location_ids.map((location_id) => ({ staff_id: inserted.id, location_id })));
  if (locError) {
    return { ok: false, error: locError.message };
  }

  revalidatePath("/admin/equipo");
  return { ok: true };
}

export async function updateStaff(id: string, values: unknown): Promise<ActionResult> {
  const parsed = staffSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase
    .from("staff")
    .update({
      display_name: data.display_name,
      position: blankToNull(data.position),
      phone: blankToNull(data.phone),
      email: blankToNull(data.email),
      hire_date: blankToNull(data.hire_date),
      calendar_color: data.calendar_color,
    })
    .eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  const { error: delError } = await supabase.from("staff_locations").delete().eq("staff_id", id);
  if (delError) {
    return { ok: false, error: delError.message };
  }
  const { error: locError } = await supabase
    .from("staff_locations")
    .insert(data.location_ids.map((location_id) => ({ staff_id: id, location_id })));
  if (locError) {
    return { ok: false, error: locError.message };
  }

  revalidatePath("/admin/equipo");
  revalidatePath(`/admin/equipo/${id}`);
  return { ok: true };
}

export async function toggleStaffActive(id: string, nextActive: boolean) {
  const supabase = await createClient();
  await supabase.from("staff").update({ is_active: nextActive }).eq("id", id);
  revalidatePath("/admin/equipo");
  revalidatePath(`/admin/equipo/${id}`);
}

export async function createSchedule(staffId: string, values: unknown): Promise<ActionResult> {
  const parsed = staffScheduleSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase.from("staff_schedules").insert({
    staff_id: staffId,
    location_id: data.location_id,
    weekday: Number(data.weekday),
    start_time: data.start_time,
    end_time: data.end_time,
  });
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/admin/equipo/${staffId}`);
  return { ok: true };
}

export async function deleteSchedule(staffId: string, scheduleId: string) {
  const supabase = await createClient();
  await supabase.from("staff_schedules").delete().eq("id", scheduleId);
  revalidatePath(`/admin/equipo/${staffId}`);
}

export async function createAbsence(staffId: string, values: unknown): Promise<ActionResult> {
  const parsed = staffAbsenceSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase.from("staff_absences").insert({
    staff_id: staffId,
    type: data.type,
    starts_at: localToUtcIso(data.starts_at),
    ends_at: localToUtcIso(data.ends_at),
    note: blankToNull(data.note),
  });
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/admin/equipo/${staffId}`);
  return { ok: true };
}

export async function deleteAbsence(staffId: string, absenceId: string) {
  const supabase = await createClient();
  await supabase.from("staff_absences").delete().eq("id", absenceId);
  revalidatePath(`/admin/equipo/${staffId}`);
}

export async function toggleStaffService(staffId: string, serviceId: string, enabled: boolean) {
  const supabase = await createClient();
  if (enabled) {
    await supabase
      .from("staff_services")
      .upsert({ staff_id: staffId, service_id: serviceId }, { onConflict: "staff_id,service_id", ignoreDuplicates: true });
  } else {
    await supabase.from("staff_services").delete().eq("staff_id", staffId).eq("service_id", serviceId);
  }
  revalidatePath(`/admin/equipo/${staffId}`);
}
