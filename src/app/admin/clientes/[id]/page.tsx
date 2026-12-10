import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Cake, Mail, MapPin, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { CustomerFormDialog } from "../customer-form-dialog";
import { DeleteCustomerButton } from "../delete-customer-button";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: customer }, { data: locations }] = await Promise.all([
    supabase
      .from("customers")
      .select(
        "id, first_name, last_name, phone, email, birth_date, notes, home_location_id, tags, registered_at"
      )
      .eq("id", id)
      .is("deleted_at", null)
      .single(),
    supabase.from("locations").select("id, name").eq("is_active", true).order("display_order"),
  ]);

  if (!customer) notFound();

  const homeLocation = (locations ?? []).find((l) => l.id === customer.home_location_id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" render={<Link href="/admin/clientes" />}>
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {customer.first_name} {customer.last_name ?? ""}
            </h1>
            <p className="text-sm text-neutral-500">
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
            <CardTitle className="text-sm font-medium text-neutral-500">Contacto</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="flex items-center gap-2">
              <Phone className="size-4 text-neutral-400" /> {customer.phone ?? "Sin teléfono"}
            </p>
            <p className="flex items-center gap-2">
              <Mail className="size-4 text-neutral-400" /> {customer.email ?? "Sin email"}
            </p>
            <p className="flex items-center gap-2">
              <Cake className="size-4 text-neutral-400" />{" "}
              {customer.birth_date
                ? new Date(customer.birth_date).toLocaleDateString("es-ES")
                : "Sin fecha de nacimiento"}
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="size-4 text-neutral-400" /> {homeLocation?.name ?? "Sin establecimiento habitual"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-neutral-500">Etiquetas</CardTitle>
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
                <p className="text-sm text-neutral-500">Sin etiquetas.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-neutral-500">Notas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap text-neutral-700">
              {customer.notes || "Sin notas."}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-neutral-500">Historial de citas</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-neutral-500">
            El historial se mostrará aquí en cuanto el módulo de Agenda esté construido (Fase 2).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
