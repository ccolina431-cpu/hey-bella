/** Convención del proyecto: 0 = lunes … 6 = domingo (coincide con staff_schedules.weekday). */
export const WEEKDAYS = [
  { value: 0, label: "Lunes" },
  { value: 1, label: "Martes" },
  { value: 2, label: "Miércoles" },
  { value: 3, label: "Jueves" },
  { value: 4, label: "Viernes" },
  { value: 5, label: "Sábado" },
  { value: 6, label: "Domingo" },
] as const;

/** Día de la semana (0 = lunes … 6 = domingo) de una fecha "YYYY-MM-DD", independiente de la hora. */
export function weekdayOf(date: string): number {
  const jsDay = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = domingo … 6 = sábado
  return (jsDay + 6) % 7;
}
