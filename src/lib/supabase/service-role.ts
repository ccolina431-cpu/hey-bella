import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/**
 * Cliente con la service role key: ignora RLS por completo. Solo para Route
 * Handlers de servidor que necesitan calcular disponibilidad o crear una
 * reserva pública (sin sesión), nunca en código de cliente. El propio
 * Route Handler es quien decide qué datos expone en su respuesta — ver
 * SECURITY.md.
 */
export function createServiceRoleClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
}
