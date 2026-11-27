/** Horario de atención evaluado en la zona horaria del local, sin importar dónde esté el cliente. */

const toMinutes = (hhmm: string): number => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** Día ISO (1 = lunes … 7 = domingo) y minutos del día en la zona horaria indicada. */
function localTime(date: Date, timeZone: string): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    day: WEEKDAYS[get('weekday')] ?? 1,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  };
}

/**
 * ¿Está abierto? Soporta horarios que cruzan la medianoche (ej. 18:30–01:00): la madrugada
 * cuenta como parte del día en que se abrió.
 */
export function isOpenAt(
  date: Date,
  opens: string,
  closes: string,
  timeZone: string,
  openDays: readonly number[] = [1, 2, 3, 4, 5, 6, 7],
): boolean {
  const { day, minutes } = localTime(date, timeZone);
  const start = toMinutes(opens);
  const end = toMinutes(closes);
  const previousDay = day === 1 ? 7 : day - 1;

  if (start <= end) return openDays.includes(day) && minutes >= start && minutes < end;
  if (minutes >= start) return openDays.includes(day);
  return minutes < end && openDays.includes(previousDay);
}
