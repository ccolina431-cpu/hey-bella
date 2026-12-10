"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ChevronsUpDown, Plus, Trash2 } from "lucide-react";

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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "cn";
import { createFreeSale, createSaleFromAppointment, searchCustomers } from "./actions";

type EligibleAppointment = {
  appointmentId: string;
  customerName: string;
  staffName: string;
  serviceName: string;
  price: number;
  startsAt: string;
};

type Service = { id: string; name: string; categoryId: string; price: number };
type Category = { id: string; name: string };
type CustomerResult = { id: string; first_name: string; last_name: string | null };

export function NewSaleDialog({
  locationId,
  eligibleAppointments,
  services,
  categories,
}: {
  locationId: string;
  eligibleAppointments: EligibleAppointment[];
  services: Service[];
  categories: Category[];
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [items, setItems] = useState<{ serviceId: string; quantity: number }[]>([{ serviceId: "", quantity: 1 }]);
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerResults, setCustomerResults] = useState<CustomerResult[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResult | null>(null);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [, startSearchTransition] = useTransition();
  const router = useRouter();

  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));
  const serviceById = new Map(services.map((s) => [s.id, s]));
  const freeTotal = items.reduce((sum, item) => sum + (serviceById.get(item.serviceId)?.price ?? 0) * item.quantity, 0);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setItems([{ serviceId: "", quantity: 1 }]);
      setSelectedCustomer(null);
      setCustomerQuery("");
      setCustomerResults([]);
    }
  }

  function handleCustomerSearch(value: string) {
    setCustomerQuery(value);
    startSearchTransition(async () => {
      const results = await searchCustomers(value);
      setCustomerResults(results as CustomerResult[]);
    });
  }

  async function handleFromAppointment(appointmentId: string) {
    setSubmitting(true);
    const result = await createSaleFromAppointment(appointmentId);
    setSubmitting(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setOpen(false);
    router.push(`/admin/ventas/${result.saleId}`);
  }

  async function handleFreeSale() {
    const cleanItems = items.filter((i) => i.serviceId);
    if (cleanItems.length === 0) {
      toast.error("Añade al menos un servicio.");
      return;
    }

    setSubmitting(true);
    const result = await createFreeSale({
      location_id: locationId,
      customer_id: selectedCustomer?.id ?? null,
      items: cleanItems.map((i) => ({ service_id: i.serviceId, quantity: i.quantity })),
    });
    setSubmitting(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setOpen(false);
    router.push(`/admin/ventas/${result.saleId}`);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button>
            <Plus className="size-4" />
            Nueva venta
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nueva venta</DialogTitle>
          <DialogDescription>Cobra una cita ya agendada o registra una venta libre.</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="cita">
          <TabsList>
            <TabsTrigger value="cita">Desde cita</TabsTrigger>
            <TabsTrigger value="libre">Venta libre</TabsTrigger>
          </TabsList>

          <TabsContent value="cita" className="space-y-2 pt-4">
            {eligibleAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay citas de hoy pendientes de cobro.</p>
            ) : (
              <div className="max-h-80 space-y-1 overflow-y-auto">
                {eligibleAppointments.map((appt) => (
                  <button
                    key={appt.appointmentId}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleFromAppointment(appt.appointmentId)}
                    className="flex w-full items-center justify-between rounded-lg border border-border px-3 py-2 text-left text-sm transition-colors hover:border-primary/40 hover:bg-muted/60 disabled:opacity-50"
                  >
                    <div>
                      <p className="font-medium">{appt.customerName}</p>
                      <p className="text-xs text-muted-foreground">
                        {appt.serviceName} · {appt.staffName} ·{" "}
                        {new Date(appt.startsAt).toLocaleTimeString("es-ES", {
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "Europe/Madrid",
                        })}
                      </p>
                    </div>
                    <span className="font-medium tabular-nums">{appt.price.toFixed(2)}€</span>
                  </button>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="libre" className="space-y-4 pt-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Clienta (opcional)</p>
              <Popover open={customerOpen} onOpenChange={setCustomerOpen}>
                <PopoverTrigger
                  render={
                    <Button type="button" variant="outline" className="w-full justify-between font-normal">
                      {selectedCustomer
                        ? [selectedCustomer.first_name, selectedCustomer.last_name].filter(Boolean).join(" ")
                        : "Buscar clienta…"}
                      <ChevronsUpDown className="size-4 opacity-50" />
                    </Button>
                  }
                />
                <PopoverContent className="w-(--anchor-width) p-0">
                  <Command shouldFilter={false}>
                    <CommandInput placeholder="Nombre, teléfono o email…" value={customerQuery} onValueChange={handleCustomerSearch} />
                    <CommandList>
                      <CommandEmpty>Sin resultados.</CommandEmpty>
                      {customerResults.map((c) => (
                        <CommandItem
                          key={c.id}
                          value={c.id}
                          onSelect={() => {
                            setSelectedCustomer(c);
                            setCustomerOpen(false);
                          }}
                        >
                          <Check className={cn("size-4", selectedCustomer?.id === c.id ? "opacity-100" : "opacity-0")} />
                          {[c.first_name, c.last_name].filter(Boolean).join(" ")}
                        </CommandItem>
                      ))}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Servicios</p>
              {items.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Select
                    items={Object.fromEntries(
                      services.map((s) => [s.id, `${s.name} (${categoryNameById.get(s.categoryId) ?? ""})`]),
                    )}
                    value={item.serviceId || null}
                    onValueChange={(value) =>
                      setItems((prev) => prev.map((it, i) => (i === index ? { ...it, serviceId: value ?? "" } : it)))
                    }
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Selecciona un servicio" />
                    </SelectTrigger>
                    <SelectContent>
                      {services.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name} · {s.price.toFixed(2)}€
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    min={1}
                    className="w-16 shrink-0"
                    value={item.quantity}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((it, i) => (i === index ? { ...it, quantity: Number(e.target.value) || 1 } : it)),
                      )
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={items.length === 1}
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setItems((prev) => [...prev, { serviceId: "", quantity: 1 }])}
              >
                <Plus className="size-4" />
                Añadir servicio
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2 text-sm">
              <span className="text-muted-foreground">Total</span>
              <span className="text-base font-semibold tabular-nums">{freeTotal.toFixed(2)}€</span>
            </div>

            <DialogFooter>
              <Button type="button" onClick={handleFreeSale} disabled={submitting}>
                {submitting ? "Creando…" : "Crear venta"}
              </Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
