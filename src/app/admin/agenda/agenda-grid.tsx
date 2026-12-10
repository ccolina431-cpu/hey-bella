"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { minutesSinceLocalMidnight } from "@/lib/timezone";
import { AppointmentFormDialog } from "./appointment-form-dialog";
import { AppointmentDetailDialog } from "./appointment-detail-dialog";

const PX_PER_MINUTE = 1.2;

export type Staff = { id: string; displayName: string; calendarColor: string };
export type Service = {
  id: string;
  name: string;
  categoryId: string;
  durationMinutes: number;
  prepMinutes: number;
  cleanupMinutes: number;
  price: number;
};
export type Category = { id: string; name: string };
export type Appointment = {
  appointmentServiceId: string;
  appointmentId: string;
  staffId: string;
  serviceId: string;
  serviceName: string;
  customerName: string;
  startsAt: string;
  endsAt: string;
  status: string;
  price: number;
};

function timeLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function AgendaGrid({
  locationId,
  timeZone,
  date,
  gridStartMinutes,
  gridEndMinutes,
  staff,
  appointments,
  services,
  categories,
  staffServiceIds,
}: {
  locationId: string;
  timeZone: string;
  date: string;
  gridStartMinutes: number;
  gridEndMinutes: number;
  staff: Staff[];
  appointments: Appointment[];
  services: Service[];
  categories: Category[];
  staffServiceIds: Record<string, string[]>;
}) {
  const [createState, setCreateState] = useState<{ staffId?: string; time?: string } | null>(null);
  const [detailAppointment, setDetailAppointment] = useState<Appointment | null>(null);

  const hourMarks: number[] = [];
  for (let m = Math.ceil(gridStartMinutes / 60) * 60; m <= gridEndMinutes; m += 60) hourMarks.push(m);

  const bodyHeight = (gridEndMinutes - gridStartMinutes) * PX_PER_MINUTE;

  function handleColumnClick(e: React.MouseEvent<HTMLDivElement>, staffId: string) {
    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    const rawMinutes = gridStartMinutes + offsetY / PX_PER_MINUTE;
    const rounded = Math.max(gridStartMinutes, Math.round(rawMinutes / 15) * 15);
    setCreateState({ staffId, time: timeLabel(rounded) });
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setCreateState({})}>
          <Plus className="size-4" />
          Nueva cita
        </Button>
      </div>

      <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
        <div className="flex min-w-max">
          <div className="w-16 shrink-0 border-r border-border">
            <div className="h-12 border-b border-border" />
            <div className="relative" style={{ height: bodyHeight }}>
              {hourMarks.map((m) => (
                <div
                  key={m}
                  className="absolute right-2 -translate-y-1/2 text-xs text-muted-foreground"
                  style={{ top: (m - gridStartMinutes) * PX_PER_MINUTE }}
                >
                  {timeLabel(m)}
                </div>
              ))}
            </div>
          </div>

          {staff.map((member) => {
            const memberAppointments = appointments.filter((a) => a.staffId === member.id);
            return (
              <div key={member.id} className="w-56 shrink-0 border-r border-border last:border-r-0">
                <div className="flex h-12 items-center gap-2 border-b border-border px-3">
                  <span
                    className="flex size-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                    style={{ backgroundColor: member.calendarColor }}
                  >
                    {initials(member.displayName)}
                  </span>
                  <span className="truncate text-sm font-medium">{member.displayName}</span>
                </div>
                <div
                  className="relative cursor-pointer bg-[length:100%_72px] bg-repeat-y transition-colors hover:bg-muted/30"
                  style={{
                    height: bodyHeight,
                    backgroundImage: "linear-gradient(to bottom, var(--border) 1px, transparent 1px)",
                  }}
                  onClick={(e) => handleColumnClick(e, member.id)}
                >
                  {memberAppointments.map((appt) => {
                    const startMin = minutesSinceLocalMidnight(appt.startsAt, timeZone);
                    const endMin = minutesSinceLocalMidnight(appt.endsAt, timeZone);
                    const top = (startMin - gridStartMinutes) * PX_PER_MINUTE;
                    const height = Math.max((endMin - startMin) * PX_PER_MINUTE, 24);
                    const cancelled = appt.status === "cancelled";
                    return (
                      <button
                        key={appt.appointmentServiceId}
                        type="button"
                        className={`absolute inset-x-1 overflow-hidden rounded-md border-l-4 px-2 py-1 text-left text-xs shadow-sm transition-shadow hover:shadow-md ${
                          cancelled
                            ? "border-border bg-muted text-muted-foreground line-through"
                            : "bg-card ring-1 ring-foreground/10"
                        }`}
                        style={{ top, height, borderLeftColor: cancelled ? undefined : member.calendarColor }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailAppointment(appt);
                        }}
                      >
                        <p className="truncate font-medium">{appt.customerName}</p>
                        <p className="truncate text-muted-foreground">{appt.serviceName}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {createState && (
        <AppointmentFormDialog
          open
          onOpenChange={(open) => !open && setCreateState(null)}
          locationId={locationId}
          date={date}
          initialStaffId={createState.staffId}
          initialTime={createState.time}
          staff={staff}
          services={services}
          categories={categories}
          staffServiceIds={staffServiceIds}
        />
      )}

      {detailAppointment && (
        <AppointmentDetailDialog
          open
          onOpenChange={(open) => !open && setDetailAppointment(null)}
          appointment={detailAppointment}
          date={date}
          timeZone={timeZone}
          staff={staff}
        />
      )}
    </div>
  );
}
