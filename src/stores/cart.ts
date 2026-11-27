import { computed } from 'nanostores';
import { persistentAtom } from '@nanostores/persistent';
import { addItem, isCartLine, itemCount, priceLines, setQuantity, totalCents } from '@/lib/cart';
import type { CartItemInput, CartLine } from '@/lib/cart';
import { getProduct, getTopping } from '@/lib/menu/catalog';

function decodeLines(raw: string): CartLine[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCartLine) : [];
  } catch {
    return [];
  }
}

/** Líneas del carrito persistidas en localStorage (sobreviven a recargas). */
export const $cartLines = persistentAtom<CartLine[]>('bf:cart', [], {
  encode: JSON.stringify,
  decode: decodeLines,
});

export const $pricedLines = computed($cartLines, (lines) =>
  priceLines(lines, { getProduct, getTopping }),
);
export const $cartTotalCents = computed($pricedLines, totalCents);
export const $cartCount = computed($pricedLines, itemCount);

export const addToCart = (input: CartItemInput): void => {
  $cartLines.set(addItem($cartLines.get(), input));
};

export const updateQuantity = (key: string, quantity: number): void => {
  $cartLines.set(setQuantity($cartLines.get(), key, quantity));
};

export const clearCart = (): void => $cartLines.set([]);
