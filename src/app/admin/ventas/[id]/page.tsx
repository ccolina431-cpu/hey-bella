import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { PaymentForm } from "./payment-form";
import { CancelSaleButton } from "./cancel-sale-button";

const STATUS_LABELS: Record<string, string> = {
  open: "Abierta",
  completed: "Cobrada",
  refunded: "Reembolsada",
  partially_refunded: "Parcialmente reembolsada",
  cancelled: "Cancelada",
};

const METHOD_LABELS: Record<string, string> = {
  cash: "Efectivo",
  card: "Tarjeta",
  bizum: "Bizum",
  transfer: "Transferencia",
  online: "Online",
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Madrid" });
}

export default async function SaleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: sale } = await supabase
    .from("sales")
    .select("id, location_id, customer_id, status, payment_status, subtotal, tax_total, total, created_at, closed_at")
    .eq("id", id)
    .single();

  if (!sale) notFound();

  const [{ data: location }, { data: items }, { data: payments }, { data: register }] = await Promise.all([
    supabase.from("locations").select("name").eq("id", sale.location_id).single(),
    supabase.from("sale_items").select("id, description, quantity, unit_price, vat_rate, total").eq("sale_id", sale.id),
    supabase.from("payments").select("id, method, amount, processed_at").eq("sale_id", sale.id).eq("status", "completed"),
    supabase.from("cash_registers").select("id").eq("location_id", sale.location_id).maybeSingle(),
  ]);

  const { data: customer } = sale.customer_id
    ? await supabase.from("customers").select("first_name, last_name").eq("id", sale.customer_id).single()
    : { data: null };

  const { data: openSession } = register
    ? await supabase.from("cash_sessions").select("id").eq("cash_register_id", register.id).eq("status", "open").maybeSingle()
    : { data: null };

  const paid = round2((payments ?? []).reduce((sum, p) => sum + p.amount, 0));
  const remaining = Math.max(round2(sale.total - paid), 0);

  const statusBadgeVariant =
    sale.status === "completed" ? "default" : sale.status === "cancelled" ? "destructive" : "secondary";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon-sm" nativeButton={false} render={<Link href="/admin/ventas" />}>
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {customer ? [customer.first_name, customer.last_name].filter(Boolean).join(" ") : "Venta sin clienta"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {location?.name} · {formatDateTime(sale.created_at)}
            </p>
          </div>
        </div>
        <Badge variant={statusBadgeVariant}>{STATUS_LABELS[sale.status] ?? sale.status}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Líneas de venta</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Precio</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(items ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.description}</TableCell>
                  <TableCell className="text-right tabular-nums">{item.quantity}</TableCell>
                  <TableCell className="text-right tabular-nums">{item.unit_price.toFixed(2)}€</TableCell>
                  <TableCell className="text-right tabular-nums font-medium">{item.total.toFixed(2)}€</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="mt-4 ml-auto w-56 space-y-1 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>Base imponible</span>
              <span className="tabular-nums">{sale.subtotal.toFixed(2)}€</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>IVA</span>
              <span className="tabular-nums">{sale.tax_total.toFixed(2)}€</span>
            </div>
            <div className="flex justify-between border-t border-border pt-1 text-base font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{sale.total.toFixed(2)}€</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {(payments ?? []).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cobros registrados</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hora</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead className="text-right">Importe</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(payments ?? []).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-muted-foreground">
                      {formatTime(p.processed_at)}
                    </TableCell>
                    <TableCell>{METHOD_LABELS[p.method] ?? p.method}</TableCell>
                    <TableCell className="text-right tabular-nums font-medium">{p.amount.toFixed(2)}€</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {sale.status === "open" && (
        <>
          {remaining > 0 &&
            (openSession ? (
              <PaymentForm key={remaining} saleId={sale.id} remaining={remaining} />
            ) : (
              <Alert>
                <AlertTitle>La caja de este establecimiento está cerrada</AlertTitle>
                <AlertDescription>
                  Abre la caja desde{" "}
                  <Link href="/admin/caja" className="font-medium underline">
                    Caja
                  </Link>{" "}
                  antes de registrar cobros.
                </AlertDescription>
              </Alert>
            ))}

          {paid === 0 && (
            <div className="flex justify-end">
              <CancelSaleButton saleId={sale.id} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
