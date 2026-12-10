const DEFAULT_TIMEZONE = "Europe/Madrid";

function timeZoneOffsetMinutes(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);

  const map: Record<string, string> = {};
  for (const part of parts) map[part.type] = part.value;

  const wallClockAsUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour),
    Number(map.minute),
    Number(map.second),
  );

  return (wallClockAsUtc - instant.getTime()) / 60000;
}

/** Convierte "YYYY-MM-DDTHH:mm" en hora local del establecimiento a un ISO string en UTC. */
export function localToUtcIso(localDateTime: string, timeZone: string = DEFAULT_TIMEZONE): string {
  const wallClockAsUtc = new Date(`${localDateTime}:00Z`);
  const offsetMinutes = timeZoneOffsetMinutes(wallClockAsUtc, timeZone);
  return new Date(wallClockAsUtc.getTime() - offsetMinutes * 60000).toISOString();
}

/** Convierte un ISO string en UTC a "YYYY-MM-DDTHH:mm" en hora local del establecimiento, para un <input type="datetime-local">. */
export function utcIsoToLocalInput(isoString: string, timeZone: string = DEFAULT_TIMEZONE): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(isoString));

  const map: Record<string, string> = {};
  for (const part of parts) map[part.type] = part.value;

  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`;
}

/** Minutos desde la medianoche local del establecimiento para un instante UTC (para posicionar en una agenda). */
export function minutesSinceLocalMidnight(isoString: string, timeZone: string = DEFAULT_TIMEZONE): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(isoString));

  const map: Record<string, string> = {};
  for (const part of parts) map[part.type] = part.value;

  return Number(map.hour) * 60 + Number(map.minute);
}

/** "YYYY-MM-DD" de hoy en la hora local del establecimiento. */
export function todayLocalDate(timeZone: string = DEFAULT_TIMEZONE): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const map: Record<string, string> = {};
  for (const part of parts) map[part.type] = part.value;
  return `${map.year}-${map.month}-${map.day}`;
}
