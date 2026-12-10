import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Cake, CalendarClock, Mail, MapPin, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { CustomerFormDialog } from "../customer-form-dialog";
import { DeleteCustomerButton } from "../delete-customer-button";

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Madrid" });
}

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: customer }, { data: locations }, { data: customerAppointments }] = await Promise.all([
    supabase
      .from("customers")
      .select(
        "id, first_name, last_name, phone, email, birth_date, notes, home_location_id, tags, registered_at"
      )
      .eq("id", id)
      .is("deleted_at", null)
      .single(),
    supabase.from("locations").select("id, name").eq("is_active", true).order("display_order"),
    supabase.from("appointments").select("id").eq("customer_id", id),
  ]);

  if (!customer) notFound();

  const homeLocation = (locations ?? []).find((l) => l.id === customer.home_location_id);

  const appointmentIds = (customerAppointments ?? []).map((a) => a.id);
  const { data: appointmentServices } =
    appointmentIds.length > 0
      ? await supabase
          .from("appointment_services")
          .select("id, service_id, staff_id, starts_at, status, price")
          .in("appointment_id", appointmentIds)
          .order("starts_at", { ascending: false })
          .limit(20)
      : { data: [] };

  const history = appointmentServices ?? [];
  const historyServiceIds = [...new Set(history.map((h) => h.service_id))];
  const historyStaffIds = [...new Set(history.map((h) => h.staff_id))];

  const [{ data: historyServices }, { data: historyStaff }] = await Promise.all([
    historyServiceIds.length > 0
      ? supabase.from("services").select("id, name").in("id", historyServiceIds)
      : Promise.resolve({ data: [] }),
    historyStaffIds.length > 0
      ? supabase.from("staff").select("id, display_name").in("id", historyStaffIds)
      : Promise.resolve({ data: [] }),
  ]);

  const serviceNameById = new Map((historyServices ?? []).map((s) => [s.id, s.name]));
  const staffNameById = new Map((historyStaff ?? []).map((s) => [s.id, s.display_name]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" nativeButton={false} render={<Link href="/admin/clientes" />}>
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {customer.first_name} {customer.last_name ?? ""}
            </h1>
            <p className="text-sm text-muted-foreground">
              Clienta desde {new Date(customer.registered_at).toLocaleDateString("es-ES")}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <CustomerFormDialog
            locations={locations ?? []}
            customer={customer}
            trigger={<Button variant="outline">Editar</Button>}
          />
          <DeleteCustomerButton customerId={customer.id} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Contacto</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="flex items-center gap-2">
              <Phone className="size-4 text-muted-foreground" /> {customer.phone ?? "Sin teléfono"}
            </p>
            <p className="flex items-center gap-2">
              <Mail className="size-4 text-muted-foreground" /> {customer.email ?? "Sin email"}
            </p>
            <p className="flex items-center gap-2">
              <Cake className="size-4 text-muted-foreground" />{" "}
              {customer.birth_date
                ? new Date(customer.birth_date).toLocaleDateString("es-ES")
                : "Sin fecha de nacimiento"}
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="size-4 text-muted-foreground" /> {homeLocation?.name ?? "Sin establecimiento habitual"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Etiquetas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1.5">
              {customer.tags.length > 0 ? (
                customer.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">Sin etiquetas.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Notas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap text-foreground/80">
              {customer.notes || "Sin notas."}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <CalendarClock className="size-4 text-muted-foreground" />
          <CardTitle className="text-sm font-medium text-muted-foreground">Historial de citas</CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Esta clienta todavía no tiene citas registradas.</p>
          ) : (
            <ul className="divide-y divide-border">
              {history.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-4 py-2.5 text-sm first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-medium">{serviceNameById.get(h.service_id) ?? "Servicio"}</p>
                    <p className="text-muted-foreground">
                      {formatDateTime(h.starts_at)} · {staffNameById.get(h.staff_id) ?? "—"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="tabular-nums">{h.price.toFixed(2)} €</span>
                    {h.status === "cancelled" && <Badge variant="outline">Cancelada</Badge>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
