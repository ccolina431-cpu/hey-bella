"use client";

import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "cn";
import { appointmentSchema, type AppointmentFormValues } from "@/lib/validations/appointment";
import { createAppointment, searchCustomers } from "./actions";
import type { Staff, Service, Category } from "./agenda-grid";

type CustomerResult = { id: string; first_name: string; last_name: string | null };

export function AppointmentFormDialog({
  open,
  onOpenChange,
  locationId,
  date,
  initialStaffId,
  initialTime,
  staff,
  services,
  categories,
  staffServiceIds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationId: string;
  date: string;
  initialStaffId?: string;
  initialTime?: string;
  staff: Staff[];
  services: Service[];
  categories: Category[];
  staffServiceIds: Record<string, string[]>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerResults, setCustomerResults] = useState<CustomerResult[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResult | null>(null);
  const [customerOpen, setCustomerOpen] = useState(false);
  const [, startSearchTransition] = useTransition();
  const router = useRouter();

  const form = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      location_id: locationId,
      customer_id: "",
      service_id: "",
      staff_id: initialStaffId ?? staff[0]?.id ?? "",
      date,
      time: initialTime ?? "09:00",
    },
  });

  const staffId = useWatch({ control: form.control, name: "staff_id" });
  const eligibleServiceIds = new Set(staffServiceIds[staffId] ?? []);
  const eligibleServices = services.filter((s) => eligibleServiceIds.has(s.id));
  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));

  function handleCustomerSearch(value: string) {
    setCustomerQuery(value);
    startSearchTransition(async () => {
      const results = await searchCustomers(value);
      setCustomerResults(results as CustomerResult[]);
    });
  }

  async function onSubmit(values: AppointmentFormValues) {
    setSubmitting(true);
    const result = await createAppointment(values);
    setSubmitting(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Cita creada.");
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva cita</DialogTitle>
          <DialogDescription>{date}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="customer_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Clienta *</FormLabel>
                  <Popover open={customerOpen} onOpenChange={setCustomerOpen}>
                    <PopoverTrigger
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full justify-between font-normal"
                        >
                          {selectedCustomer
                            ? [selectedCustomer.first_name, selectedCustomer.last_name].filter(Boolean).join(" ")
                            : "Buscar clienta…"}
                          <ChevronsUpDown className="size-4 opacity-50" />
                        </Button>
                      }
                    />
                    <PopoverContent className="w-(--anchor-width) p-0">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Nombre, teléfono o email…"
                          value={customerQuery}
                          onValueChange={handleCustomerSearch}
                        />
                        <CommandList>
                          <CommandEmpty>Sin resultados.</CommandEmpty>
                          {customerResults.map((c) => (
                            <CommandItem
                              key={c.id}
                              value={c.id}
                              onSelect={() => {
                                setSelectedCustomer(c);
                                field.onChange(c.id);
                                setCustomerOpen(false);
                              }}
                            >
                              <Check
                                className={cn("size-4", selectedCustomer?.id === c.id ? "opacity-100" : "opacity-0")}
                              />
                              {[c.first_name, c.last_name].filter(Boolean).join(" ")}
                            </CommandItem>
                          ))}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="staff_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Trabajadora *</FormLabel>
                  <Select
                    items={Object.fromEntries(staff.map((s) => [s.id, s.displayName]))}
                    value={field.value || null}
                    onValueChange={(value) => {
                      field.onChange(value ?? "");
                      form.setValue("service_id", "");
                    }}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {staff.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.displayName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="service_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Servicio *</FormLabel>
                  {eligibleServices.length === 0 ? (
                    <p className="text-sm text-neutral-500">
                      Esta trabajadora no tiene servicios habilitados (ver módulo Equipo).
                    </p>
                  ) : (
                    <Select
                      items={Object.fromEntries(
                        eligibleServices.map((s) => [s.id, `${s.name} (${categoryNameById.get(s.categoryId) ?? ""})`]),
                      )}
                      value={field.value || null}
                      onValueChange={(value) => field.onChange(value ?? "")}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Selecciona un servicio" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {eligibleServices.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} · {s.durationMinutes} min · {s.price.toFixed(2)}€
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hora *</FormLabel>
                  <FormControl>
                    <Input {...field} type="time" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={submitting || eligibleServices.length === 0}>
                {submitting ? "Guardando…" : "Crear cita"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
