"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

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
import { Checkbox } from "@/components/ui/checkbox";
import { staffSchema, type StaffFormValues } from "@/lib/validations/staff";
import { createStaff, updateStaff } from "./actions";

type Location = { id: string; name: string };

type Staff = {
  id: string;
  display_name: string;
  position: string | null;
  phone: string | null;
  email: string | null;
  hire_date: string | null;
  calendar_color: string;
  location_ids: string[];
};

function toFormValues(staff?: Staff): StaffFormValues {
  return {
    display_name: staff?.display_name ?? "",
    position: staff?.position ?? "",
    phone: staff?.phone ?? "",
    email: staff?.email ?? "",
    hire_date: staff?.hire_date ?? "",
    calendar_color: staff?.calendar_color ?? "#9f1239",
    location_ids: staff?.location_ids ?? [],
  };
}

export function StaffFormDialog({
  locations,
  staff,
  trigger,
}: {
  locations: Location[];
  staff?: Staff;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const isEditing = !!staff;

  const form = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
    defaultValues: toFormValues(staff),
  });

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) form.reset(toFormValues(staff));
  }

  async function onSubmit(values: StaffFormValues) {
    setSubmitting(true);
    const result = isEditing ? await updateStaff(staff!.id, values) : await createStaff(values);
    setSubmitting(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success(isEditing ? "Trabajadora actualizada." : "Trabajadora creada.");
    setOpen(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger as React.ReactElement} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar trabajadora" : "Nueva trabajadora"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Actualiza los datos de esta trabajadora."
              : "Da de alta a una nueva trabajadora del equipo."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="flex gap-3">
              <FormField
                control={form.control}
                name="display_name"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel>Nombre *</FormLabel>
                    <FormControl>
                      <Input {...field} autoFocus />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="calendar_color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Color</FormLabel>
                    <FormControl>
                      <input
                        type="color"
                        value={field.value}
                        onChange={field.onChange}
                        className="h-8 w-12 cursor-pointer rounded-lg border border-input p-0.5"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="position"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Puesto</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Ej. Estilista, Manicurista" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Teléfono</FormLabel>
                    <FormControl>
                      <Input {...field} type="tel" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="hire_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha de alta</FormLabel>
                  <FormControl>
                    <Input {...field} type="date" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="location_ids"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Establecimientos *</FormLabel>
                  <div className="space-y-2">
                    {locations.map((location) => (
                      <label key={location.id} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={field.value.includes(location.id)}
                          onCheckedChange={(checked) => {
                            field.onChange(
                              checked
                                ? [...field.value, location.id]
                                : field.value.filter((id) => id !== location.id),
                            );
                          }}
                        />
                        {location.name}
                      </label>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Guardando…" : isEditing ? "Guardar cambios" : "Crear trabajadora"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
