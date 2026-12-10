"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/lib/auth/session";
import { freeSaleSchema, paymentSchema } from "@/lib/validations/sale";

export type ActionResult = { ok: true } | { ok: false; error: string };
export type CreateSaleResult = { ok: true; saleId: string } | { ok: false; error: string };

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeTotals(items: { unitPrice: number; quantity: number; vatRate: number }[]) {
  let total = 0;
  let taxTotal = 0;
  for (const item of items) {
    const lineTotal = item.unitPrice * item.quantity;
    total += lineTotal;
    taxTotal += lineTotal - lineTotal / (1 + item.vatRate / 100);
  }
  return { subtotal: round2(total - taxTotal), taxTotal: round2(taxTotal), total: round2(total) };
}

export async function createSaleFromAppointment(appointmentId: string): Promise<CreateSaleResult> {
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: appointment } = await supabase
    .from("appointments")
    .select("id, location_id, customer_id, status")
    .eq("id", appointmentId)
    .single();
  if (!appointment) return { ok: false, error: "Cita no encontrada." };
  if (appointment.status === "cancelled") return { ok: false, error: "La cita está cancelada." };

  const { data: existingSale } = await supabase
    .from("sales")
    .select("id")
    .eq("appointment_id", appointmentId)
    .neq("status", "cancelled")
    .maybeSingle();
  if (existingSale) return { ok: false, error: "Esta cita ya tiene una venta asociada." };

  const { data: services } = await supabase
    .from("appointment_services")
    .select("service_id, staff_id, price, vat_rate")
    .eq("appointment_id", appointmentId)
    .neq("status", "cancelled");
  if (!services || services.length === 0) return { ok: false, error: "La cita no tiene servicios activos." };

  const { data: serviceRows } = await supabase
    .from("services")
    .select("id, name")
    .in("id", services.map((s) => s.service_id));
  const nameById = new Map((serviceRows ?? []).map((s) => [s.id, s.name]));

  const { subtotal, taxTotal, total } = computeTotals(
    services.map((s) => ({ unitPrice: s.price, quantity: 1, vatRate: s.vat_rate })),
  );

  const { data: sale, error: saleError } = await supabase
    .from("sales")
    .insert({
      location_id: appointment.location_id,
      customer_id: appointment.customer_id,
      appointment_id: appointment.id,
      staff_id: services[0].staff_id,
      status: "open",
      subtotal,
      tax_total: taxTotal,
      total,
      payment_status: "unpaid",
      created_by: profile.id,
    })
    .select("id")
    .single();
  if (saleError || !sale) return { ok: false, error: saleError?.message ?? "No se pudo crear la venta." };

  const { error: itemsError } = await supabase.from("sale_items").insert(
    services.map((s) => ({
      sale_id: sale.id,
      item_type: "service" as const,
      reference_id: s.service_id,
      description: nameById.get(s.service_id) ?? "Servicio",
      quantity: 1,
      unit_price: s.price,
      vat_rate: s.vat_rate,
      commission_staff_id: s.staff_id,
      total: s.price,
    })),
  );

  if (itemsError) {
    await supabase.from("sales").delete().eq("id", sale.id);
    return { ok: false, error: itemsError.message };
  }

  revalidatePath("/admin/ventas");
  return { ok: true, saleId: sale.id };
}

export async function createFreeSale(values: unknown): Promise<CreateSaleResult> {
  const parsed = freeSaleSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const data = parsed.data;

  const profile = await requireProfile();
  const supabase = await createClient();

  const serviceIds = data.items.map((i) => i.service_id);
  const [{ data: services }, { data: locationServices }] = await Promise.all([
    supabase.from("services").select("id, name, is_active").in("id", serviceIds),
    supabase
      .from("location_services")
      .select("service_id, price, vat_rate, is_active")
      .eq("location_id", data.location_id)
      .in("service_id", serviceIds),
  ]);

  const serviceById = new Map((services ?? []).map((s) => [s.id, s]));
  const priceByService = new Map((locationServices ?? []).map((ls) => [ls.service_id, ls]));

  for (const item of data.items) {
    const service = serviceById.get(item.service_id);
    const priceRow = priceByService.get(item.service_id);
    if (!service || !service.is_active || !priceRow || !priceRow.is_active) {
      return { ok: false, error: "Alguno de los servicios seleccionados no está disponible en este establecimiento." };
    }
  }

  const itemsWithPrice = data.items.map((item) => {
    const priceRow = priceByService.get(item.service_id)!;
    return { ...item, unitPrice: priceRow.price, vatRate: priceRow.vat_rate };
  });

  const { subtotal, taxTotal, total } = computeTotals(
    itemsWithPrice.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity, vatRate: i.vatRate })),
  );

  const { data: sale, error: saleError } = await supabase
    .from("sales")
    .insert({
      location_id: data.location_id,
      customer_id: data.customer_id,
      status: "open",
      subtotal,
      tax_total: taxTotal,
      total,
      payment_status: "unpaid",
      created_by: profile.id,
    })
    .select("id")
    .single();
  if (saleError || !sale) return { ok: false, error: saleError?.message ?? "No se pudo crear la venta." };

  const { error: itemsError } = await supabase.from("sale_items").insert(
    itemsWithPrice.map((item) => ({
      sale_id: sale.id,
      item_type: "service" as const,
      reference_id: item.service_id,
      description: serviceById.get(item.service_id)!.name,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      vat_rate: item.vatRate,
      total: round2(item.unitPrice * item.quantity),
    })),
  );

  if (itemsError) {
    await supabase.from("sales").delete().eq("id", sale.id);
    return { ok: false, error: itemsError.message };
  }

  revalidatePath("/admin/ventas");
  return { ok: true, saleId: sale.id };
}

export async function addPayment(saleId: string, values: unknown): Promise<ActionResult> {
  const parsed = paymentSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos no válidos." };
  }
  const { method, amount } = parsed.data;

  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: sale } = await supabase
    .from("sales")
    .select("id, location_id, total, status, appointment_id")
    .eq("id", saleId)
    .single();
  if (!sale) return { ok: false, error: "Venta no encontrada." };
  if (sale.status !== "open") return { ok: false, error: "Esta venta ya no admite cobros." };

  const { data: existingPayments } = await supabase
    .from("payments")
    .select("amount")
    .eq("sale_id", saleId)
    .eq("status", "completed");
  const paidSoFar = (existingPayments ?? []).reduce((sum, p) => sum + p.amount, 0);
  const remaining = round2(sale.total - paidSoFar);
  if (remaining <= 0) return { ok: false, error: "Esta venta ya está totalmente cobrada." };
  if (amount > remaining + 0.01) {
    return { ok: false, error: `El importe supera lo pendiente (${remaining.toFixed(2)}€).` };
  }

  const { data: cashRegister } = await supabase
    .from("cash_registers")
    .select("id")
    .eq("location_id", sale.location_id)
    .maybeSingle();
  if (!cashRegister) return { ok: false, error: "No hay una caja configurada para este establecimiento." };

  const { data: cashSession } = await supabase
    .from("cash_sessions")
    .select("id")
    .eq("cash_register_id", cashRegister.id)
    .eq("status", "open")
    .maybeSingle();
  if (!cashSession) return { ok: false, error: "Abre la caja de este establecimiento antes de registrar cobros." };

  const { error: paymentError } = await supabase.from("payments").insert({
    sale_id: saleId,
    method,
    amount,
    status: "completed",
    created_by: profile.id,
  });
  if (paymentError) return { ok: false, error: paymentError.message };

  const { error: movementError } = await supabase.from("cash_movements").insert({
    cash_session_id: cashSession.id,
    type: "sale_payment",
    method,
    amount,
    concept: "Cobro de venta",
    reference_sale_id: saleId,
    created_by: profile.id,
  });
  if (movementError) return { ok: false, error: movementError.message };

  const newPaidTotal = round2(paidSoFar + amount);
  const isFullyPaid = newPaidTotal >= sale.total - 0.01;

  const { error: updateError } = await supabase
    .from("sales")
    .update({
      payment_status: isFullyPaid ? "paid" : "partial",
      status: isFullyPaid ? "completed" : "open",
      closed_at: isFullyPaid ? new Date().toISOString() : null,
    })
    .eq("id", saleId);
  if (updateError) return { ok: false, error: updateError.message };

  if (isFullyPaid && sale.appointment_id) {
    await supabase.from("appointments").update({ payment_status: "paid" }).eq("id", sale.appointment_id);
  }

  revalidatePath(`/admin/ventas/${saleId}`);
  revalidatePath("/admin/ventas");
  return { ok: true };
}

export async function cancelSale(saleId: string): Promise<ActionResult> {
  const supabase = await createClient();

  const { data: sale } = await supabase.from("sales").select("id, status").eq("id", saleId).single();
  if (!sale) return { ok: false, error: "Venta no encontrada." };
  if (sale.status !== "open") return { ok: false, error: "Solo se pueden cancelar ventas abiertas." };

  const { data: payments } = await supabase
    .from("payments")
    .select("id")
    .eq("sale_id", saleId)
    .eq("status", "completed");
  if (payments && payments.length > 0) {
    return { ok: false, error: "No se puede cancelar una venta con cobros registrados." };
  }

  const { error } = await supabase.from("sales").update({ status: "cancelled" }).eq("id", saleId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/ventas");
  revalidatePath(`/admin/ventas/${saleId}`);
  return { ok: true };
}

export async function searchCustomers(query: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("search_customers", { search_term: query.trim() || null, max_rows: 20 });
  return data ?? [];
}
