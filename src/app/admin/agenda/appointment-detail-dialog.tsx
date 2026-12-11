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
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { minutesSinceLocalMidnight } from "@/lib/timezone";
import { moveAppointmentSchema, type MoveAppointmentFormValues } from "@/lib/validations/appointment";
import { cancelAppointment, moveAppointment } from "./actions";
import type { Staff, Appointment } from "./agenda-grid";

function timeLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function AppointmentDetailDialog({
  open,
  onOpenChange,
  appointment,
  date,
  timeZone,
  staff,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: Appointment;
  date: string;
  timeZone: string;
  staff: Staff[];
}) {
  const [mode, setMode] = useState<"view" | "move" | "cancel">("view");
  const [submitting, setSubmitting] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [now] = useState(() => Date.now());
  const router = useRouter();

  const form = useForm<MoveAppointmentFormValues>({
    resolver: zodResolver(moveAppointmentSchema),
    defaultValues: {
      staff_id: appointment.staffId,
      date,
      time: timeLabel(minutesSinceLocalMidnight(appointment.startsAt, timeZone)),
    },
  });

  const isCancelled = appointment.status === "cancelled";
  const hasHappened = new Date(appointment.endsAt).getTime() < now;

  async function handleCopyReviewLink() {
    const url = `${window.location.origin}/resenas/${appointment.appointmentId}`;
    await navigator.clipboard.writeText(url);
    toast.success("Enlace de reseña copiado.");
  }

  async function onMoveSubmit(values: MoveAppointmentFormValues) {
    setSubmitting(true);
    const result = await moveAppointment(appointment.appointmentServiceId, values);
    setSubmitting(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Cita movida.");
    onOpenChange(false);
    router.refresh();
  }

  async function handleCancel() {
    setSubmitting(true);
    const result = await cancelAppointment(appointment.appointmentId, cancelReason || undefined);
    setSubmitting(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Cita cancelada.");
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{appointment.customerName}</DialogTitle>
          <DialogDescription>{appointment.serviceName}</DialogDescription>
        </DialogHeader>

        {mode === "view" && (
          <div className="space-y-4">
            <div className="space-y-1 text-sm">
              <p>
                <span className="text-neutral-500">Hora: </span>
                {timeLabel(minutesSinceLocalMidnight(appointment.startsAt, timeZone))}–
                {timeLabel(minutesSinceLocalMidnight(appointment.endsAt, timeZone))}
              </p>
              <p>
                <span className="text-neutral-500">Precio: </span>
                {appointment.price.toFixed(2)}€
              </p>
              <p>
                <span className="text-neutral-500">Estado: </span>
                {isCancelled ? "Cancelada" : appointment.status}
              </p>
            </div>
            {!isCancelled && hasHappened && (
              <Button type="button" variant="outline" className="w-full" onClick={handleCopyReviewLink}>
                Copiar enlace de reseña
              </Button>
            )}
            {!isCancelled && (
              <DialogFooter className="gap-2 sm:gap-2">
                <Button type="button" variant="outline" className="text-destructive" onClick={() => setMode("cancel")}>
                  Cancelar cita
                </Button>
                <Button type="button" onClick={() => setMode("move")}>
                  Mover
                </Button>
              </DialogFooter>
            )}
          </div>
        )}

        {mode === "cancel" && (
          <div className="space-y-4">
            <p className="text-sm text-neutral-500">¿Seguro que quieres cancelar esta cita?</p>
            <Textarea
              placeholder="Motivo (opcional)"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={2}
            />
            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" onClick={() => setMode("view")}>
                Volver
              </Button>
              <Button type="button" className="bg-destructive" disabled={submitting} onClick={handleCancel}>
                {submitting ? "Cancelando…" : "Confirmar cancelación"}
              </Button>
            </DialogFooter>
          </div>
        )}

        {mode === "move" && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onMoveSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="staff_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trabajadora *</FormLabel>
                    <Select
                      items={Object.fromEntries(staff.map((s) => [s.id, s.displayName]))}
                      value={field.value || null}
                      onValueChange={(value) => field.onChange(value ?? "")}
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
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fecha *</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" />
                      </FormControl>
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
              </div>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button type="button" variant="outline" onClick={() => setMode("view")}>
                  Volver
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Guardando…" : "Guardar"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
