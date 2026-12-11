"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";
import { customerSchema } from "@/lib/validations/customer";

export type ActionResult = { ok: true } | { ok: false; error: string };

function blankToNull(value: string | undefined): string | null {
  return value && value.length > 0 ? value : null;
}

function blankPhoneToNull(value: string | undefined): string | null {
  return value && value.length > 0 ? normalizePhone(value) : null;
}

export async function createCustomer(values: unknown): Promise<ActionResult> {
  const parsed = customerSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("customers").insert({
    first_name: data.first_name,
    last_name: blankToNull(data.last_name),
    phone: blankPhoneToNull(data.phone),
    email: blankToNull(data.email),
    birth_date: blankToNull(data.birth_date),
    notes: blankToNull(data.notes),
    home_location_id: blankToNull(data.home_location_id),
    tags: data.tags,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/clientes");
  return { ok: true };
}

export async function updateCustomer(id: string, values: unknown): Promise<ActionResult> {
  const parsed = customerSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update({
      first_name: data.first_name,
      last_name: blankToNull(data.last_name),
      phone: blankPhoneToNull(data.phone),
      email: blankToNull(data.email),
      birth_date: blankToNull(data.birth_date),
      notes: blankToNull(data.notes),
      home_location_id: blankToNull(data.home_location_id),
      tags: data.tags,
    })
    .eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/clientes");
  revalidatePath(`/admin/clientes/${id}`);
  return { ok: true };
}

export async function softDeleteCustomer(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/clientes");
  return { ok: true };
}
