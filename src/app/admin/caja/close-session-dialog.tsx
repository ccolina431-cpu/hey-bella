"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { closeCashSessionSchema, type CloseCashSessionValues } from "@/lib/validations/cash-session";
import { closeCashSession } from "./actions";

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function CloseSessionDialog({ sessionId, expectedCash }: { sessionId: string; expectedCash: number }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const form = useForm<CloseCashSessionValues>({
    resolver: zodResolver(closeCashSessionSchema),
    defaultValues: { closing_balance_declared: 0, notes: "" },
  });

  const declared = useWatch({ control: form.control, name: "closing_balance_declared" });
  const difference = round2((declared ?? 0) - expectedCash);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) form.reset({ closing_balance_declared: 0, notes: "" });
  }

  async function onSubmit(values: CloseCashSessionValues) {
    setSubmitting(true);
    const result = await closeCashSession(sessionId, values);
    setSubmitting(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Caja cerrada.");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            <Lock className="size-4" />
            Cerrar caja
          </Button>
        }
      />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Cerrar caja</DialogTitle>
          <DialogDescription>Cuenta el efectivo físico del cajón e indica el importe.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="rounded-lg bg-muted/60 px-3 py-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Efectivo esperado</span>
                <span className="font-medium">{expectedCash.toFixed(2)}€</span>
              </div>
            </div>

            <FormField
              control={form.control}
              name="closing_balance_declared"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Efectivo contado (€) *</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                      autoFocus
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div
              className={`rounded-lg px-3 py-2 text-sm font-medium ${
                difference === 0
                  ? "bg-muted/60 text-muted-foreground"
                  : difference > 0
                    ? "bg-chart-2/10 text-foreground"
                    : "bg-destructive/10 text-destructive"
              }`}
            >
              Descuadre: {difference > 0 ? "+" : ""}
              {difference.toFixed(2)}€
            </div>

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notas</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={2} placeholder="Opcional" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Cerrando…" : "Confirmar cierre"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
