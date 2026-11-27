/** Formato de horario y días para mostrar al cliente. */

const DAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/** "18:30" → "6:30 PM"; "23:00" → "11 PM". */
export function formatTime(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour12} ${period}` : `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export const formatHours = (opens: string, closes: string): string =>
  `${formatTime(opens)} – ${formatTime(closes)}`;

/** [1..7] → "Todos los días"; [1..6] → "Lun a Sáb"; [1,3,5] → "Lun, Mié y Vie". */
export function formatDays(days: readonly number[]): string {
  const sorted = [...new Set(days)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
  if (sorted.length === 7) return 'Todos los días';
  if (sorted.length === 0) return 'Cerrado';
  const consecutive = sorted.every((d, i) => i === 0 || d === (sorted[i - 1] ?? 0) + 1);
  const name = (d: number) => DAY_SHORT[d - 1] ?? '';
  if (consecutive && sorted.length >= 3)
    return `${name(sorted[0] ?? 1)} a ${name(sorted.at(-1) ?? 7)}`;
  const names = sorted.map(name);
  return names.length === 1
    ? (names[0] ?? '')
    : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
}

/** Días ISO → nombres de schema.org para los datos estructurados. */
export const SCHEMA_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];
