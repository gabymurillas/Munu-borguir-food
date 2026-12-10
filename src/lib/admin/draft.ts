import type { MenuInput } from '@/lib/menu/schema';

/**
 * Lógica pura del panel admin: trabaja sobre el JSON editable del menú (precios en dólares,
 * tal como está en `src/data/menu.json`). Los cambios se acumulan en un borrador y se
 * publican todos juntos en un solo commit.
 */

export type ProductInput = MenuInput['products'][number];

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/, '');
}

/** Id con formato válido y que no choque con `taken` (agrega -2, -3…). */
export function uniqueId(text: string, taken: Iterable<string>, fallback = 'producto'): string {
  const used = new Set(taken);
  const base = slugify(text) || fallback;
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

/** "2,5" · "2.50" · "$3" → número con 2 decimales; `undefined` si no es un precio válido. */
export function parsePrice(text: string): number | undefined {
  const clean = text
    .trim()
    .replace(/^\$\s*/, '')
    .replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return undefined;
  const value = Math.round(Number(clean) * 100) / 100;
  return value > 0 && value < 10_000 ? value : undefined;
}

export const priceToInput = (value: number | undefined): string =>
  value === undefined ? '' : value.toFixed(2);

/** Precio más bajo del producto (para listas y tarjetas). */
export const lowestPrice = (product: ProductInput): number =>
  product.variants ? Math.min(...product.variants.map((v) => v.price)) : (product.price ?? 0);

/** Inserta o reemplaza un producto. `previousId` permite renombrar sin duplicar. */
export function upsertProduct(
  menu: MenuInput,
  product: ProductInput,
  previousId?: string,
): MenuInput {
  const key = previousId ?? product.id;
  const exists = menu.products.some((p) => p.id === key);
  return {
    ...menu,
    products: exists
      ? menu.products.map((p) => (p.id === key ? product : p))
      : [...menu.products, product],
  };
}

/** Quita un producto y las promos que lo usaban (si no, el menú quedaría inválido). */
export function removeProduct(menu: MenuInput, id: string): MenuInput {
  return {
    ...menu,
    products: menu.products.filter((p) => p.id !== id),
    promos: menu.promos.filter((promo) => promo.kind !== 'product' || promo.productId !== id),
  };
}

export const setSoldOut = (menu: MenuInput, id: string, soldOut: boolean): MenuInput => ({
  ...menu,
  products: menu.products.map((p) => {
    if (p.id !== id) return p;
    const { soldOut: _previous, ...rest } = p;
    return soldOut ? { ...rest, soldOut: true } : rest;
  }),
});

const stable = (value: unknown) => JSON.stringify(value);

/** Cuántos productos difieren entre lo publicado y el borrador. */
export function countChanges(published: MenuInput, draft: MenuInput): number {
  const before = new Map(published.products.map((p) => [p.id, stable(p)]));
  const after = new Map(draft.products.map((p) => [p.id, stable(p)]));
  let changes = 0;
  for (const [id, value] of after) if (before.get(id) !== value) changes += 1;
  for (const id of before.keys()) if (!after.has(id)) changes += 1;
  return changes;
}
