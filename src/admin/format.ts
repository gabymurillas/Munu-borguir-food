/** Utilidades puras del panel (testeadas en tests/admin-format.test.ts). */

/** "Borguir Clásica" → "borguir-clasica" (mismo formato que exige la base de datos). */
export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

/** Slug que no choca con los existentes: "papas", "papas-2", "papas-3"… */
export function uniqueSlug(value: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  const base = slugify(value) || 'item';
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base.slice(0, 56)}-${n}`;
    if (!used.has(candidate)) return candidate;
  }
}

/**
 * Interpreta un precio escrito por una persona: acepta "3.5", "3,50", " $4 ".
 * Devuelve null si no es un monto válido (negativo, vacío, más de 2 decimales, absurdo).
 */
export function parsePrice(input: string): number | null {
  const cleaned = input.replace(/[$\s]/g, '').replace(',', '.');
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export const priceToInput = (value: number | null | undefined): string =>
  value === null || value === undefined ? '' : value.toFixed(2);

/** "hace 3 min", "hace 2 h", "hace 1 día". */
export function timeAgo(date: Date, now = new Date()): string {
  const minutes = Math.max(0, Math.round((now.getTime() - date.getTime()) / 60_000));
  if (minutes < 1) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  return `hace ${days} ${days === 1 ? 'día' : 'días'}`;
}

/** Mueve un elemento de `from` a `to` sin mutar la lista original. */
export function move<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return [...list];
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
}
