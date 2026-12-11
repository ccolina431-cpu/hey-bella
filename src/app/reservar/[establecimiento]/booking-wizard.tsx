"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, CalendarCheck, ChevronLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ServiceOption } from "./establishment-page";

type Slot = { staffId: string; displayName: string; startsAt: string; endsAt: string };

type Step = "datetime" | "details" | "done";

const STEPS: { key: Step; label: string }[] = [
  { key: "datetime", label: "Hora" },
  { key: "details", label: "Datos" },
  { key: "done", label: "Confirmar" },
];

function nextDays(count: number, timeZone: string): { date: string; label: string }[] {
  const days: { date: string; label: string }[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + i);
    const date = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    const label = new Intl.DateTimeFormat("es-ES", { timeZone, weekday: "short", day: "numeric", month: "short" }).format(d);
    days.push({ date, label });
  }
  return days;
}

function formatTime(iso: string, timeZone: string): string {
  return new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone });
}

function formatFullDate(iso: string, timeZone: string): string {
  return new Date(iso).toLocaleString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });
}

function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function BookingWizard({
  locationId,
  locationName,
  locationAddress,
  timeZone,
  service,
  onExit,
}: {
  locationId: string;
  locationName: string;
  locationAddress: string | null;
  timeZone: string;
  service: ServiceOption;
  onExit: () => void;
}) {
  const [renderedAt] = useState(() => Date.now());
  const [step, setStep] = useState<Step>("datetime");
  const [date, setDate] = useState<string | null>(() => nextDays(1, timeZone)[0]?.date ?? null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string | "any" | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{
    serviceName: string;
    staffName: string;
    startsAt: string;
  } | null>(null);

  const days = useMemo(() => nextDays(14, timeZone), [timeZone]);

  useEffect(() => {
    if (date) loadSlots(date);
    // Solo al montar: `date` ya arranca con el primer día por defecto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slotsByTime = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const slot of slots) {
      const list = map.get(slot.startsAt) ?? [];
      list.push(slot);
      map.set(slot.startsAt, list);
    }
    return [...map.entries()].sort(([a], [b]) => Date.parse(a) - Date.parse(b));
  }, [slots]);

  const staffForSelectedTime = selectedTime ? (slotsByTime.find(([t]) => t === selectedTime)?.[1] ?? []) : [];

  async function loadSlots(forDate: string) {
    setLoadingSlots(true);
    setSlotsError(null);
    setSelectedTime(null);
    setSelectedStaffId(null);
    try {
      const params = new URLSearchParams({ location_id: locationId, service_id: service.id, date: forDate });
      const res = await fetch(`/api/availability?${params.toString()}`);
      if (!res.ok) throw new Error();
      const body = await res.json();
      setSlots(body.slots ?? []);
    } catch {
      setSlotsError("No se pudo cargar la disponibilidad. Inténtalo de nuevo.");
    } finally {
      setLoadingSlots(false);
    }
  }

  async function handleSubmit() {
    if (!date || !selectedTime) return;
    setSubmitting(true);
    setSubmitError(null);

    const time = new Date(selectedTime).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });

    try {
      const res = await fetch("/api/reservas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location_id: locationId,
          service_id: service.id,
          staff_id: selectedStaffId && selectedStaffId !== "any" ? selectedStaffId : undefined,
          date,
          time,
          customer: {
            first_name: firstName,
            last_name: lastName || undefined,
            phone,
            email: email || undefined,
            notes: notes || undefined,
          },
          website,
          rendered_at: renderedAt,
        }),
      });
      const body = await res.json();
      if (!res.ok || !body.ok) {
        setSubmitError(body.error ?? "No se pudo completar la reserva.");
        return;
      }
      if (body.appointment) {
        setConfirmed({
          serviceName: body.appointment.serviceName,
          staffName: body.appointment.staffName,
          startsAt: body.appointment.startsAt,
        });
      }
      setStep("done");
    } catch {
      setSubmitError("No se pudo completar la reserva. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  if (step === "done") {
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <CalendarCheck className="mx-auto mb-4 size-10 text-primary" />
        <h2 className="text-xl font-semibold">¡Solicitud de cita enviada!</h2>
        {confirmed ? (
          <p className="mt-2 text-sm text-muted-foreground">
            {confirmed.serviceName} con {confirmed.staffName}, el {formatFullDate(confirmed.startsAt, timeZone)} en{" "}
            {locationName}. Te confirmaremos la cita en breve.
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Nos pondremos en contacto para confirmar tu cita.</p>
        )}
        <Button variant="outline" className="mt-6" onClick={onExit}>
          Volver a servicios
        </Button>
      </Card>
    );
  }

  return (
    <div>
      <nav className="mb-8 flex items-center gap-2 text-sm">
        <button type="button" onClick={onExit} className="text-muted-foreground hover:text-foreground">
          Servicios
        </button>
        {STEPS.map((s) => (
          <span key={s.key} className="flex items-center gap-2">
            <span className="text-muted-foreground">›</span>
            <span className={cn(step === s.key ? "font-medium text-foreground" : "text-muted-foreground")}>
              {s.label}
            </span>
          </span>
        ))}
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_280px]">
        <div className="min-w-0">
          {step === "datetime" && (
            <div className="space-y-6">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {days.map((d) => (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => {
                      setDate(d.date);
                      loadSlots(d.date);
                    }}
                    className={cn(
                      "shrink-0 rounded-xl border px-3 py-2 text-sm capitalize transition-colors",
                      date === d.date
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card hover:bg-muted/40",
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              {!date && <p className="text-sm text-muted-foreground">Elige un día para ver las horas disponibles.</p>}

              {date && (
                <div>
                  {loadingSlots ? (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" /> Buscando horas disponibles…
                    </div>
                  ) : slotsError ? (
                    <p className="text-sm text-destructive">{slotsError}</p>
                  ) : slotsByTime.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No quedan horas libres este día. Prueba otra fecha.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {slotsByTime.map(([time, staffAtTime]) => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => {
                            setSelectedTime(time);
                            setSelectedStaffId(staffAtTime.length > 1 ? "any" : staffAtTime[0].staffId);
                          }}
                          className={cn(
                            "rounded-lg border px-3 py-2 text-sm tabular-nums transition-colors",
                            selectedTime === time
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card hover:bg-muted/40",
                          )}
                        >
                          {formatTime(time, timeZone)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {selectedTime && staffForSelectedTime.length > 1 && (
                <div className="space-y-2">
                  <Label>¿Con quién prefieres?</Label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedStaffId("any")}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-sm transition-colors",
                        selectedStaffId === "any"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card hover:bg-muted/40",
                      )}
                    >
                      Cualquiera
                    </button>
                    {staffForSelectedTime.map((s) => (
                      <button
                        key={s.staffId}
                        type="button"
                        onClick={() => setSelectedStaffId(s.staffId)}
                        className={cn(
                          "rounded-lg border px-3 py-1.5 text-sm transition-colors",
                          selectedStaffId === s.staffId
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card hover:bg-muted/40",
                        )}
                      >
                        {s.displayName}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedTime && selectedStaffId && (
                <Button onClick={() => setStep("details")} className="w-full sm:w-auto">
                  Continuar
                </Button>
              )}
            </div>
          )}

          {step === "details" && date && selectedTime && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setStep("datetime")}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft className="size-4" /> {formatFullDate(selectedTime, timeZone)}
              </button>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="first_name">Nombre *</Label>
                  <Input id="first_name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="last_name">Apellidos</Label>
                  <Input id="last_name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Teléfono *</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="notes">Algo que debamos saber (opcional)</Label>
                <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
              </div>

              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                className="hidden"
                aria-hidden="true"
              />

              {submitError && <p className="text-sm text-destructive">{submitError}</p>}

              <Button
                onClick={handleSubmit}
                disabled={submitting || !firstName.trim() || !phone.trim()}
                className="w-full sm:w-auto"
              >
                {submitting ? <Loader2 className="size-4 animate-spin" /> : "Confirmar reserva"}
              </Button>
            </div>
          )}
        </div>

        <div>
          <div className="sticky top-10 space-y-4 rounded-xl border border-border bg-card p-5">
            <div>
              <p className="font-semibold">{locationName}</p>
              {locationAddress && <p className="mt-1 text-sm text-muted-foreground">{locationAddress}</p>}
            </div>
            <div className="border-t border-border pt-4">
              <p className="font-medium">{service.name}</p>
              <p className="text-sm text-muted-foreground">{formatDuration(service.durationMinutes)}</p>
              {date && selectedTime && (
                <p className="mt-2 text-sm text-muted-foreground">{capitalizeFirst(formatFullDate(selectedTime, timeZone))}</p>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-border pt-4 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{service.price.toFixed(2)}€</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
