import type { Product, Topping } from '@/lib/menu/types';

/**
 * Lógica pura del carrito. Las líneas solo guardan identificadores: el precio siempre se
 * calcula con el menú vigente, así un cambio de precio nunca deja montos viejos guardados.
 */

export const MAX_QUANTITY = 50;
export const MAX_NOTE_LENGTH = 140;

export interface CartLine {
  key: string;
  productId: string;
  variantId: string;
  toppingIds: string[];
  note: string;
  quantity: number;
}

export interface CartItemInput {
  productId: string;
  variantId: string;
  toppingIds?: string[];
  note?: string;
  quantity?: number;
}

export interface CatalogLookup {
  getProduct(id: string): Product | undefined;
  getTopping(id: string): Topping | undefined;
}

export interface PricedLine extends CartLine {
  product: Product;
  variantLabel: string;
  toppings: Topping[];
  unitCents: number;
  totalCents: number;
}

const clampQuantity = (n: number) => Math.max(0, Math.min(MAX_QUANTITY, Math.trunc(n)));

/** Misma combinación de producto, variante, toppings y nota = misma línea. */
export function lineKey(input: CartItemInput): string {
  const toppings = [...(input.toppingIds ?? [])].sort().join(',');
  const note = (input.note ?? '').trim().toLowerCase();
  return [input.productId, input.variantId, toppings, note].join('|');
}

export function addItem(lines: CartLine[], input: CartItemInput): CartLine[] {
  const key = lineKey(input);
  const quantity = clampQuantity(input.quantity ?? 1);
  if (quantity === 0) return lines;

  const existing = lines.find((line) => line.key === key);
  if (existing) {
    return lines.map((line) =>
      line.key === key ? { ...line, quantity: clampQuantity(line.quantity + quantity) } : line,
    );
  }
  return [
    ...lines,
    {
      key,
      productId: input.productId,
      variantId: input.variantId,
      toppingIds: [...(input.toppingIds ?? [])].sort(),
      note: (input.note ?? '').trim().slice(0, MAX_NOTE_LENGTH),
      quantity,
    },
  ];
}

export function setQuantity(lines: CartLine[], key: string, quantity: number): CartLine[] {
  const next = clampQuantity(quantity);
  if (next === 0) return lines.filter((line) => line.key !== key);
  return lines.map((line) => (line.key === key ? { ...line, quantity: next } : line));
}

/** Enriquece las líneas con datos del menú y descarta las que ya no existen o están agotadas. */
export function priceLines(lines: CartLine[], catalog: CatalogLookup): PricedLine[] {
  return lines.flatMap((line) => {
    const product = catalog.getProduct(line.productId);
    const variant = product?.variants.find((v) => v.id === line.variantId);
    if (!product || product.soldOut || !variant) return [];

    const toppings = line.toppingIds
      .map((id) => catalog.getTopping(id))
      .filter((t): t is Topping => t !== undefined);
    const unitCents = variant.priceCents + toppings.reduce((sum, t) => sum + t.priceCents, 0);

    return [
      {
        ...line,
        product,
        variantLabel: variant.label,
        toppings,
        unitCents,
        totalCents: unitCents * line.quantity,
      },
    ];
  });
}

export const totalCents = (lines: PricedLine[]): number =>
  lines.reduce((sum, line) => sum + line.totalCents, 0);

export const itemCount = (lines: Pick<CartLine, 'quantity'>[]): number =>
  lines.reduce((sum, line) => sum + line.quantity, 0);

/** Valida datos leídos de localStorage (pueden estar corruptos o ser de otra versión). */
export function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.key === 'string' &&
    typeof v.productId === 'string' &&
    typeof v.variantId === 'string' &&
    Array.isArray(v.toppingIds) &&
    v.toppingIds.every((t) => typeof t === 'string') &&
    typeof v.note === 'string' &&
    typeof v.quantity === 'number' &&
    v.quantity > 0
  );
}
