import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type CurrentProfile = {
  id: string;
  fullName: string;
  email: string | null;
  roleKey: string;
  roleName: string;
  locationIds: string[];
};

/**
 * Carga el perfil + rol + establecimientos del usuario autenticado.
 * `cache()` evita repetir la consulta dentro de la misma petición al
 * renderizar varios Server Components que la necesitan.
 */
export const getCurrentProfile = cache(async (): Promise<CurrentProfile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role_id")
    .eq("id", user.id)
    .eq("is_active", true)
    .single();

  if (error || !profile) return null;

  const [{ data: role }, { data: userLocations }] = await Promise.all([
    supabase.from("roles").select("key, name").eq("id", profile.role_id).single(),
    supabase.from("user_locations").select("location_id").eq("user_id", profile.id),
  ]);

  return {
    id: profile.id,
    fullName: profile.full_name,
    email: profile.email,
    roleKey: role?.key ?? "",
    roleName: role?.name ?? "",
    locationIds: (userLocations ?? []).map((ul) => ul.location_id),
  };
});

export async function requireProfile(): Promise<CurrentProfile> {
  const profile = await getCurrentProfile();
  if (!profile) {
    throw new Error("No hay una sesión activa.");
  }
  return profile;
}
