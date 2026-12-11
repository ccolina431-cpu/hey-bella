"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";

import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: true } | { ok: false; error: string };

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function currentPhotos(locationId: string): Promise<{ photos: string[]; slug: string } | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("locations").select("photos, slug").eq("id", locationId).single();
  if (!data) return null;
  return { photos: Array.isArray(data.photos) ? (data.photos as string[]) : [], slug: data.slug };
}

export async function uploadLocationPhoto(locationId: string, formData: FormData): Promise<ActionResult> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Selecciona una imagen." };
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return { ok: false, error: "Solo se permiten imágenes JPG, PNG o WebP." };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { ok: false, error: "La imagen no puede superar 8 MB." };
  }

  const current = await currentPhotos(locationId);
  if (!current) return { ok: false, error: "Establecimiento no encontrado." };

  const supabase = await createClient();
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${locationId}/${randomUUID()}.${extension}`;

  const { error: uploadError } = await supabase.storage.from("location-photos").upload(path, file, {
    contentType: file.type,
  });
  if (uploadError) return { ok: false, error: uploadError.message };

  const { error: updateError } = await supabase
    .from("locations")
    .update({ photos: [...current.photos, path] })
    .eq("id", locationId);
  if (updateError) return { ok: false, error: updateError.message };

  revalidatePath("/admin/configuracion/establecimientos");
  revalidatePath(`/reservar/${current.slug}`);
  return { ok: true };
}

export async function removeLocationPhoto(locationId: string, path: string): Promise<ActionResult> {
  const current = await currentPhotos(locationId);
  if (!current) return { ok: false, error: "Establecimiento no encontrado." };

  const supabase = await createClient();
  const { error: storageError } = await supabase.storage.from("location-photos").remove([path]);
  if (storageError) return { ok: false, error: storageError.message };

  const { error: updateError } = await supabase
    .from("locations")
    .update({ photos: current.photos.filter((p) => p !== path) })
    .eq("id", locationId);
  if (updateError) return { ok: false, error: updateError.message };

  revalidatePath("/admin/configuracion/establecimientos");
  revalidatePath(`/reservar/${current.slug}`);
  return { ok: true };
}
