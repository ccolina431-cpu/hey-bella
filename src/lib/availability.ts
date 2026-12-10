import { localToUtcIso } from "@/lib/timezone";

export type ScheduleWindow = {
  staffId: string;
  startTime: string; // "HH:MM:SS" o "HH:MM", hora local del establecimiento
  endTime: string;
};

export type TimeInterval = {
  startsAt: string; // ISO UTC
  endsAt: string; // ISO UTC
};

export type StaffAbsence = TimeInterval & { staffId: string };
export type StaffBooking = TimeInterval & { staffId: string };
export type ResourceBooking = TimeInterval & { resourceId: string };

export type StaffCandidate = {
  staffId: string;
  displayName: string;
};

export type ComputeAvailableSlotsParams = {
  date: string; // "YYYY-MM-DD" local, día que se está consultando
  timeZone: string;
  blockMinutes: number; // duración total que ocupa el hueco (prep + servicio + limpieza)
  slotStepMinutes: number; // paso entre huecos candidatos, ej. 15
  staff: StaffCandidate[];
  schedules: ScheduleWindow[]; // ya filtrados al día/establecimiento relevantes
  absences: StaffAbsence[];
  bookings: StaffBooking[];
  requiredResourceIds: string[];
  resourceBookings: ResourceBooking[];
};

export type AvailableSlot = {
  staffId: string;
  displayName: string;
  startsAt: string; // ISO UTC
  endsAt: string; // ISO UTC
};

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && aEnd > bStart;
}

/**
 * Calcula los huecos disponibles de un día concreto, a partir de datos ya leídos de la
 * base de datos real (horarios, ausencias, citas existentes y reservas de recursos).
 * Función pura: no accede a la base de datos, para que su lógica se pueda verificar
 * de forma aislada antes de probarla end-to-end.
 */
export function computeAvailableSlots(params: ComputeAvailableSlotsParams): AvailableSlot[] {
  const {
    date,
    timeZone,
    blockMinutes,
    slotStepMinutes,
    staff,
    schedules,
    absences,
    bookings,
    requiredResourceIds,
    resourceBookings,
  } = params;

  const staffNameById = new Map(staff.map((s) => [s.staffId, s.displayName]));
  const slots: AvailableSlot[] = [];

  const blockMs = blockMinutes * 60000;
  const stepMs = slotStepMinutes * 60000;

  for (const window of schedules) {
    const displayName = staffNameById.get(window.staffId);
    if (!displayName) continue;

    const windowStartMs = Date.parse(localToUtcIso(`${date}T${window.startTime.slice(0, 5)}`, timeZone));
    const windowEndMs = Date.parse(localToUtcIso(`${date}T${window.endTime.slice(0, 5)}`, timeZone));

    const staffAbsences = absences
      .filter((a) => a.staffId === window.staffId)
      .map((a) => ({ startMs: Date.parse(a.startsAt), endMs: Date.parse(a.endsAt) }));
    const staffBookings = bookings
      .filter((b) => b.staffId === window.staffId)
      .map((b) => ({ startMs: Date.parse(b.startsAt), endMs: Date.parse(b.endsAt) }));
    const resourceBookingsMs = resourceBookings.map((rb) => ({
      resourceId: rb.resourceId,
      startMs: Date.parse(rb.startsAt),
      endMs: Date.parse(rb.endsAt),
    }));

    let candidateStartMs = windowStartMs;
    while (true) {
      const candidateEndMs = candidateStartMs + blockMs;
      if (candidateEndMs > windowEndMs) break;

      const blockedByAbsence = staffAbsences.some((a) => overlaps(candidateStartMs, candidateEndMs, a.startMs, a.endMs));
      const blockedByBooking = staffBookings.some((b) => overlaps(candidateStartMs, candidateEndMs, b.startMs, b.endMs));
      const blockedByResource = requiredResourceIds.some((resourceId) =>
        resourceBookingsMs.some(
          (rb) => rb.resourceId === resourceId && overlaps(candidateStartMs, candidateEndMs, rb.startMs, rb.endMs),
        ),
      );

      if (!blockedByAbsence && !blockedByBooking && !blockedByResource) {
        slots.push({
          staffId: window.staffId,
          displayName,
          startsAt: new Date(candidateStartMs).toISOString(),
          endsAt: new Date(candidateEndMs).toISOString(),
        });
      }

      candidateStartMs += stepMs;
    }
  }

  return slots.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}
