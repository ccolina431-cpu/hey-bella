import { Wallet, Clock, ArrowDownRight, ArrowUpRight } from "lucide-react";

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
import { OpenSessionForm } from "./open-session-form";
import { MovementFormDialog } from "./movement-form-dialog";
import { CloseSessionDialog } from "./close-session-dialog";

const TYPE_LABELS: Record<string, string> = {
  income: "Ingreso",
  expense: "Gasto",
  withdrawal: "Retirada",
  sale_payment: "Cobro de venta",
};

const METHOD_LABELS: Record<string, string> = {
  cash: "Efectivo",
  card: "Tarjeta",
  bizum: "Bizum",
  transfer: "Transferencia",
  online: "Online",
  other: "Otro",
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Madrid" });
}

export default async function CajaPage() {
  const supabase = await createClient();
  const activeLocationPreference = await getActiveLocationPreference();

  const { data: locations } = await supabase
    .from("locations")
    .select("id, name")
    .eq("is_active", true)
    .order("display_order");

  const location =
    (activeLocationPreference !== ALL_LOCATIONS
      ? (locations ?? []).find((l) => l.id === activeLocationPreference)
      : null) ?? (locations ?? [])[0];

  if (!location) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">Caja</h1>
        <p className="text-sm text-muted-foreground">No hay ningún establecimiento activo configurado.</p>
      </div>
    );
  }

  const { data: register } = await supabase
    .from("cash_registers")
    .select("id, name")
    .eq("location_id", location.id)
    .maybeSingle();

  if (!register) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">Caja</h1>
        <p className="text-sm text-muted-foreground">
          Este establecimiento no tiene una caja configurada todavía.
        </p>
      </div>
    );
  }

  const { data: session } = await supabase
    .from("cash_sessions")
    .select("id, opened_at, opening_balance, status")
    .eq("cash_register_id", register.id)
    .eq("status", "open")
    .maybeSingle();

  const { data: closedSessions } = await supabase
    .from("cash_sessions")
    .select("id, opened_at, closed_at, opening_balance, closing_balance_declared, difference")
    .eq("cash_register_id", register.id)
    .eq("status", "closed")
    .order("closed_at", { ascending: false })
    .limit(5);

  type Movement = {
    id: string;
    type: "income" | "expense" | "withdrawal" | "sale_payment";
    method: string;
    amount: number;
    concept: string;
    created_at: string;
  };

  let movements: Movement[] = [];
  let expectedCash = 0;
  let totalIncomeCash = 0;
  let totalOutflowCash = 0;

  if (session) {
    const { data } = await supabase
      .from("cash_movements")
      .select("id, type, method, amount, concept, created_at")
      .eq("cash_session_id", session.id)
      .order("created_at", { ascending: false });
    movements = data ?? [];

    const cashMovements = movements.filter((m) => m.method === "cash");
    totalIncomeCash = round2(
      cashMovements.filter((m) => m.type === "income" || m.type === "sale_payment").reduce((s, m) => s + m.amount, 0),
    );
    totalOutflowCash = round2(
      cashMovements.filter((m) => m.type === "expense" || m.type === "withdrawal").reduce((s, m) => s + m.amount, 0),
    );
    expectedCash = round2(session.opening_balance + totalIncomeCash - totalOutflowCash);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Caja</h1>
          <p className="text-sm text-muted-foreground">
            {register.name} · {location.name}
          </p>
        </div>
        {session && (
          <div className="flex gap-2">
            <MovementFormDialog sessionId={session.id} />
            <CloseSessionDialog sessionId={session.id} expectedCash={expectedCash} />
          </div>
        )}
      </div>

      {!session ? (
        <OpenSessionForm locationId={location.id} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Abierta desde</CardTitle>
                <Clock className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-lg font-semibold">{formatDateTime(session.opened_at)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Fondo inicial</CardTitle>
                <Wallet className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tabular-nums">{session.opening_balance.toFixed(2)}€</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Entradas en efectivo</CardTitle>
                <ArrowDownRight className="size-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tabular-nums text-emerald-700">+{totalIncomeCash.toFixed(2)}€</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Efectivo esperado</CardTitle>
                <ArrowUpRight className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tabular-nums">{expectedCash.toFixed(2)}€</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Movimientos de esta caja</CardTitle>
            </CardHeader>
            <CardContent>
              {movements.length === 0 ? (
                <p className="text-sm text-muted-foreground">Todavía no hay movimientos registrados.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Hora</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Método</TableHead>
                      <TableHead>Concepto</TableHead>
                      <TableHead className="text-right">Importe</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {movements.map((m) => {
                      const isOutflow = m.type === "expense" || m.type === "withdrawal";
                      return (
                        <TableRow key={m.id}>
                          <TableCell className="text-muted-foreground">{formatDateTime(m.created_at)}</TableCell>
                          <TableCell>{TYPE_LABELS[m.type] ?? m.type}</TableCell>
                          <TableCell>{METHOD_LABELS[m.method] ?? m.method}</TableCell>
                          <TableCell>{m.concept}</TableCell>
                          <TableCell
                            className={`text-right tabular-nums font-medium ${isOutflow ? "text-destructive" : "text-emerald-700"}`}
                          >
                            {isOutflow ? "−" : "+"}
                            {m.amount.toFixed(2)}€
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {(closedSessions ?? []).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Historial de cajas cerradas</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cierre</TableHead>
                  <TableHead className="text-right">Fondo inicial</TableHead>
                  <TableHead className="text-right">Contado</TableHead>
                  <TableHead className="text-right">Descuadre</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(closedSessions ?? []).map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="text-muted-foreground">{s.closed_at ? formatDateTime(s.closed_at) : "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{s.opening_balance.toFixed(2)}€</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {(s.closing_balance_declared ?? 0).toFixed(2)}€
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant={s.difference === 0 ? "secondary" : s.difference && s.difference < 0 ? "destructive" : "default"}>
                        {s.difference !== null ? `${s.difference > 0 ? "+" : ""}${s.difference.toFixed(2)}€` : "—"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
