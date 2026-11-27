/** Horario de atención evaluado en la zona horaria del local, sin importar dónde esté el cliente. */

const toMinutes = (hhmm: string): number => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Minutos transcurridos del día en la zona horaria indicada. */
export function minutesInTimeZone(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return get('hour') * 60 + get('minute');
}

/** Soporta horarios que cruzan la medianoche (ej. 18:30–01:00). */
export function isOpenAt(date: Date, opens: string, closes: string, timeZone: string): boolean {
  const now = minutesInTimeZone(date, timeZone);
  const start = toMinutes(opens);
  const end = toMinutes(closes);
  return start <= end ? now >= start && now < end : now >= start || now < end;
}
