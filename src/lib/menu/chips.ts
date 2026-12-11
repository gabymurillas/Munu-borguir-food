import type { Category, Menu } from './types';

/** Id del chip de productos destacados. */
export const POPULAR_CHIP_ID = 'populares';

/**
 * Un chip de la barra de categorías. Muestra una sola categoría o, si varias comparten
 * `group`, todas ellas como pestañas secundarias (ej. "Combos" → Perros, Hamburguesas…).
 */
export interface Chip {
  /** Id del chip: el de su primera categoría, o `populares`. También es el #hash de la URL. */
  id: string;
  label: string;
  categories: Category[];
}

/** Chips en el orden del menú: "Populares" (si hay destacados) y luego cada categoría o grupo. */
export function buildChips(menu: Menu): Chip[] {
  const chips: Chip[] = [];
  if (menu.products.some((p) => p.featured)) {
    chips.push({ id: POPULAR_CHIP_ID, label: 'Populares', categories: [] });
  }

  const byGroup = new Map<string, Chip>();
  // Una categoría sin productos no muestra chip (ej. si se movieron todos a otra).
  const used = new Set(menu.products.map((p) => p.categoryId));
  for (const category of menu.categories.filter((c) => used.has(c.id))) {
    if (!category.group) {
      chips.push({ id: category.id, label: category.name, categories: [category] });
      continue;
    }
    const existing = byGroup.get(category.group);
    if (existing) {
      existing.categories.push(category);
    } else {
      const chip: Chip = { id: category.id, label: category.group, categories: [category] };
      byGroup.set(category.group, chip);
      chips.push(chip);
    }
  }
  return chips;
}

export interface Selection {
  chipId: string;
  /** Categoría visible dentro del chip; vacío en "Populares". */
  categoryId: string;
}

/**
 * Traduce un #hash (id de chip o de cualquier categoría) a la selección que le corresponde.
 * Devuelve `undefined` si el hash no apunta a nada del menú.
 */
export function selectionForHash(chips: Chip[], hash: string): Selection | undefined {
  const id = decodeURIComponent(hash.replace(/^#/, ''));
  if (!id) return undefined;
  for (const chip of chips) {
    if (chip.id === id) return { chipId: chip.id, categoryId: chip.categories[0]?.id ?? '' };
    if (chip.categories.some((c) => c.id === id)) return { chipId: chip.id, categoryId: id };
  }
  return undefined;
}

export function defaultSelection(chips: Chip[]): Selection {
  const first = chips[0];
  return { chipId: first?.id ?? '', categoryId: first?.categories[0]?.id ?? '' };
}
