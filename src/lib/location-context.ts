import "server-only";
import { cookies } from "next/headers";
import { ACTIVE_LOCATION_COOKIE, ALL_LOCATIONS } from "@/lib/location-constants";

export { ALL_LOCATIONS };

/**
 * Valor elegido en el selector superior. Es solo una preferencia de
 * visualización: el backend y RLS vuelven a comprobar el acceso real al
 * establecimiento en cada consulta, nunca confían en esta cookie.
 */
export async function getActiveLocationPreference(): Promise<string | typeof ALL_LOCATIONS> {
  const cookieStore = await cookies();
  return cookieStore.get(ACTIVE_LOCATION_COOKIE)?.value ?? ALL_LOCATIONS;
}
