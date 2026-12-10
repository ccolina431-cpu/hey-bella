"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth/session";
import { cashMovementSchema, closeCashSessionSchema, openCashSessionSchema } from "@/lib/validations/cash-session";

export type ActionResult = { ok: true } | { ok: false; error: string };

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function openCashSession(values: unknown): Promise<ActionResult> {
  const parsed = openCashSessionSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const { location_id, opening_balance } = parsed.data;

  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: register } = await supabase
    .from("cash_registers")
    .select("id")
    .eq("location_id", location_id)
    .maybeSingle();
  if (!register) return { ok: false, error: "No hay una caja configurada para este establecimiento." };

  const { data: openSession } = await supabase
    .from("cash_sessions")
    .select("id")
    .eq("cash_register_id", register.id)
    .eq("status", "open")
    .maybeSingle();
  if (openSession) return { ok: false, error: "Ya hay una caja abierta para este establecimiento." };

  const { error } = await supabase.from("cash_sessions").insert({
    cash_register_id: register.id,
    opened_by: profile.id,
    opening_balance,
    status: "open",
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/caja");
  return { ok: true };
}

export async function closeCashSession(sessionId: string, values: unknown): Promise<ActionResult> {
  const parsed = closeCashSessionSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const { closing_balance_declared, notes } = parsed.data;

  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: session } = await supabase
    .from("cash_sessions")
    .select("id, opening_balance, status")
    .eq("id", sessionId)
    .single();
  if (!session) return { ok: false, error: "Sesión de caja no encontrada." };
  if (session.status !== "open") return { ok: false, error: "Esta caja ya está cerrada." };

  const { data: movements } = await supabase
    .from("cash_movements")
    .select("type, method, amount")
    .eq("cash_session_id", sessionId)
    .eq("method", "cash");

  const cashDelta = (movements ?? []).reduce((sum, m) => {
    const sign = m.type === "expense" || m.type === "withdrawal" ? -1 : 1;
    return sum + sign * m.amount;
  }, 0);
  const expected = round2(session.opening_balance + cashDelta);
  const difference = round2(closing_balance_declared - expected);

  const { error } = await supabase
    .from("cash_sessions")
    .update({
      closed_by: profile.id,
      closed_at: new Date().toISOString(),
      closing_balance_declared,
      closing_balance_expected: expected,
      difference,
      status: "closed",
      notes: notes || null,
    })
    .eq("id", sessionId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/caja");
  return { ok: true };
}

export async function recordCashMovement(sessionId: string, values: unknown): Promise<ActionResult> {
  const parsed = cashMovementSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }

  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: session } = await supabase.from("cash_sessions").select("id, status").eq("id", sessionId).single();
  if (!session) return { ok: false, error: "Sesión de caja no encontrada." };
  if (session.status !== "open") return { ok: false, error: "Esta caja ya está cerrada." };

  const { error } = await supabase.from("cash_movements").insert({
    cash_session_id: sessionId,
    type: parsed.data.type,
    method: parsed.data.method,
    amount: parsed.data.amount,
    concept: parsed.data.concept,
    created_by: profile.id,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/caja");
  return { ok: true };
}
