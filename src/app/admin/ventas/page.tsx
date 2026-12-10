import Link from "next/link";
import { Receipt } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { createClient } from "@/lib/supabase/server";
import { getActiveLocationPreference, ALL_LOCATIONS } from "@/lib/location-context";
import { todayLocalDate } from "@/lib/timezone";
import { NewSaleDialog } from "./new-sale-dialog";

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
}

export default async function VentasPage() {
  const supabase = await createClient();
  const activeLocationPreference = await getActiveLocationPreference();

  const { data: locations } = await supabase
    .from("locations")
    .select("id, name, timezone")
    .eq("is_active", true)
    .order("display_order");

  const location =
    (activeLocationPreference !== ALL_LOCATIONS
      ? (locations ?? []).find((l) => l.id === activeLocationPreference)
      : null) ?? (locations ?? [])[0];

  if (!location) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">Ventas</h1>
        <p className="text-sm text-muted-foreground">No hay ningún establecimiento activo configurado.</p>
      </div>
    );
  }

  const today = todayLocalDate(location.timezone);
  const dayStartUtc = new Date(`${today}T00:00:00Z`).toISOString();
  const dayEndUtc = new Date(`${shiftDate(today, 1)}T00:00:00Z`).toISOString();

  const [{ data: categories }, { data: services }, { data: locationServices }, { data: todayAppointmentServices }] =
    await Promise.all([
      supabase.from("service_categories").select("id, name, display_order").order("display_order"),
      supabase.from("services").select("id, category_id, name, is_active").eq("is_active", true),
      supabase.from("location_services").select("service_id, price, is_active").eq("location_id", location.id),
      supabase
        .from("appointment_services")
        .select("appointment_id, service_id, staff_id, price, starts_at")
        .gte("starts_at", dayStartUtc)
        .lt("starts_at", dayEndUtc)
        .neq("status", "cancelled"),
    ]);

  const priceByService = new Map((locationServices ?? []).filter((ls) => ls.is_active).map((ls) => [ls.service_id, ls.price]));
  const offeredServices = (services ?? [])
    .filter((s) => priceByService.has(s.id))
    .map((s) => ({ id: s.id, name: s.name, categoryId: s.category_id, price: priceByService.get(s.id)! }));

  const appointmentIds = [...new Set((todayAppointmentServices ?? []).map((a) => a.appointment_id))];

  const [{ data: appointments }, { data: existingSales }] = await Promise.all([
    appointmentIds.length > 0
      ? supabase.from("appointments").select("id, location_id, customer_id, status").in("id", appointmentIds)
      : Promise.resolve({ data: [] }),
    appointmentIds.length > 0
      ? supabase.from("sales").select("appointment_id").in("appointment_id", appointmentIds).neq("status", "cancelled")
      : Promise.resolve({ data: [] }),
  ]);

  const soldAppointmentIds = new Set((existingSales ?? []).map((s) => s.appointment_id));
  const locationAppointments = (appointments ?? []).filter(
    (a) => a.location_id === location.id && a.status !== "cancelled" && !soldAppointmentIds.has(a.id),
  );
  const locationAppointmentIds = new Set(locationAppointments.map((a) => a.id));

  const eligibleServiceRows = (todayAppointmentServices ?? []).filter((a) => locationAppointmentIds.has(a.appointment_id));
  const staffIds = [...new Set(eligibleServiceRows.map((a) => a.staff_id))];
  const serviceIds = [...new Set(eligibleServiceRows.map((a) => a.service_id))];
  const customerIds = [...new Set(locationAppointments.map((a) => a.customer_id))];

  const [{ data: staffRows }, { data: serviceRows }, { data: customerRows }] = await Promise.all([
    staffIds.length > 0 ? supabase.from("staff").select("id, display_name").in("id", staffIds) : Promise.resolve({ data: [] }),
    serviceIds.length > 0 ? supabase.from("services").select("id, name").in("id", serviceIds) : Promise.resolve({ data: [] }),
    customerIds.length > 0
      ? supabase.from("customers").select("id, first_name, last_name").in("id", customerIds)
      : Promise.resolve({ data: [] }),
  ]);

  const staffNameById = new Map((staffRows ?? []).map((s) => [s.id, s.display_name]));
  const serviceNameById = new Map((serviceRows ?? []).map((s) => [s.id, s.name]));
  const customerById = new Map((appointments ?? []).map((a) => [a.id, a.customer_id]));
  const customerNameById = new Map((customerRows ?? []).map((c) => [c.id, [c.first_name, c.last_name].filter(Boolean).join(" ")]));

  const eligibleAppointments = eligibleServiceRows.map((a) => ({
    appointmentId: a.appointment_id,
    customerName: customerNameById.get(customerById.get(a.appointment_id) ?? "") ?? "Clienta",
    staffName: staffNameById.get(a.staff_id) ?? "Trabajadora",
    serviceName: serviceNameById.get(a.service_id) ?? "Servicio",
    price: a.price,
    startsAt: a.starts_at,
  }));

  const [{ data: openSales }, { data: completedToday }] = await Promise.all([
    supabase
      .from("sales")
      .select("id, customer_id, total, created_at, payment_status")
      .eq("location_id", location.id)
      .eq("status", "open")
      .order("created_at", { ascending: false }),
    supabase
      .from("sales")
      .select("id, customer_id, total, closed_at")
      .eq("location_id", location.id)
      .eq("status", "completed")
      .gte("closed_at", dayStartUtc)
      .lt("closed_at", dayEndUtc)
      .order("closed_at", { ascending: false }),
  ]);

  const saleCustomerIds = [
    ...new Set([...(openSales ?? []), ...(completedToday ?? [])].map((s) => s.customer_id).filter(Boolean)),
  ] as string[];

  const { data: saleCustomers } =
    saleCustomerIds.length > 0
      ? await supabase.from("customers").select("id, first_name, last_name").in("id", saleCustomerIds)
      : { data: [] };
  const saleCustomerNameById = new Map(
    (saleCustomers ?? []).map((c) => [c.id, [c.first_name, c.last_name].filter(Boolean).join(" ")]),
  );

  const openSaleIds = (openSales ?? []).map((s) => s.id);
  const { data: openSalePayments } =
    openSaleIds.length > 0
      ? await supabase.from("payments").select("sale_id, amount").in("sale_id", openSaleIds).eq("status", "completed")
      : { data: [] };
  const paidBySale = new Map<string, number>();
  for (const p of openSalePayments ?? []) {
    paidBySale.set(p.sale_id, (paidBySale.get(p.sale_id) ?? 0) + p.amount);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Ventas</h1>
          <p className="text-sm text-muted-foreground">{location.name}</p>
        </div>
        <NewSaleDialog locationId={location.id} eligibleAppointments={eligibleAppointments} services={offeredServices} categories={categories ?? []} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pendientes de cobro</CardTitle>
        </CardHeader>
        <CardContent>
          {(openSales ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay ventas abiertas.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Clienta</TableHead>
                  <TableHead>Creada</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Pendiente</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {(openSales ?? []).map((sale) => {
                  const paid = paidBySale.get(sale.id) ?? 0;
                  const pending = Math.max(sale.total - paid, 0);
                  return (
                    <TableRow key={sale.id}>
                      <TableCell className="font-medium">
                        {sale.customer_id ? (saleCustomerNameById.get(sale.customer_id) ?? "Clienta") : "Sin clienta"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatTime(sale.created_at)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{sale.total.toFixed(2)}€</TableCell>
                      <TableCell className="text-right tabular-nums font-medium">{pending.toFixed(2)}€</TableCell>
                      <TableCell className="text-right">
                        <Link href={`/admin/ventas/${sale.id}`} className="text-sm font-medium text-primary hover:underline">
                          {sale.payment_status === "partial" ? "Continuar cobro" : "Cobrar"}
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Cobradas hoy</CardTitle>
          <Receipt className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {(completedToday ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Todavía no hay ventas cobradas hoy.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Clienta</TableHead>
                  <TableHead>Hora</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {(completedToday ?? []).map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell className="font-medium">
                      {sale.customer_id ? (saleCustomerNameById.get(sale.customer_id) ?? "Clienta") : "Sin clienta"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {sale.closed_at ? formatTime(sale.closed_at) : "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{sale.total.toFixed(2)}€</TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary">
                        <Link href={`/admin/ventas/${sale.id}`}>Ver</Link>
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
