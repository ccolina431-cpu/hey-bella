"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { serviceCategorySchema } from "@/lib/validations/service-category";
import { serviceSchema } from "@/lib/validations/service";

export type ActionResult = { ok: true } | { ok: false; error: string };

function blankToNull(value: string | undefined): string | null {
  return value && value.length > 0 ? value : null;
}

export async function createCategory(values: unknown): Promise<ActionResult> {
  const parsed = serviceCategorySchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("service_categories")
    .select("display_order")
    .order("display_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { error } = await supabase
    .from("service_categories")
    .insert({ name: parsed.data.name, display_order: (last?.display_order ?? 0) + 10 });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/servicios");
  return { ok: true };
}

export async function updateCategory(id: string, values: unknown): Promise<ActionResult> {
  const parsed = serviceCategorySchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("service_categories")
    .update({ name: parsed.data.name })
    .eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/servicios");
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const supabase = await createClient();

  const { count } = await supabase
    .from("services")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);

  if (count && count > 0) {
    return { ok: false, error: "No se puede eliminar: la categoría tiene servicios asociados." };
  }

  const { error } = await supabase.from("service_categories").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/servicios");
  return { ok: true };
}

export async function createService(values: unknown): Promise<ActionResult> {
  const parsed = serviceSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from("services")
    .insert({
      category_id: data.category_id,
      name: data.name,
      description: blankToNull(data.description),
      duration_minutes: data.duration_minutes,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? "No se pudo crear el servicio." };
  }

  const { error: priceError } = await supabase.from("location_services").insert(
    data.prices.map((p) => ({ service_id: inserted.id, location_id: p.location_id, price: p.price })),
  );
  if (priceError) {
    return { ok: false, error: priceError.message };
  }

  revalidatePath("/admin/servicios");
  return { ok: true };
}

export async function updateService(id: string, values: unknown): Promise<ActionResult> {
  const parsed = serviceSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;
  const supabase = await createClient();

  const { error } = await supabase
    .from("services")
    .update({
      category_id: data.category_id,
      name: data.name,
      description: blankToNull(data.description),
      duration_minutes: data.duration_minutes,
    })
    .eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  const { error: priceError } = await supabase
    .from("location_services")
    .upsert(
      data.prices.map((p) => ({ service_id: id, location_id: p.location_id, price: p.price })),
      { onConflict: "service_id,location_id" },
    );
  if (priceError) {
    return { ok: false, error: priceError.message };
  }

  revalidatePath("/admin/servicios");
  return { ok: true };
}

export async function toggleServiceActive(id: string, nextActive: boolean) {
  const supabase = await createClient();
  await supabase.from("services").update({ is_active: nextActive }).eq("id", id);
  revalidatePath("/admin/servicios");
}
