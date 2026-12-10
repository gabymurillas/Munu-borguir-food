import { describe, expect, it } from 'vitest';
import {
  addItem,
  isCartLine,
  itemCount,
  lineKey,
  priceLines,
  setQuantity,
  totalCents,
} from '@/lib/cart';
import { getProduct, getTopping } from '@/lib/menu/catalog';

const catalog = { getProduct, getTopping };

describe('cart', () => {
  it('agrupa la misma combinación en una sola línea', () => {
    let lines = addItem([], {
      productId: 'mc-borguir',
      variantId: 'default',
      toppingIds: ['tocineta', 'pepinillos'],
    });
    lines = addItem(lines, {
      productId: 'mc-borguir',
      variantId: 'default',
      toppingIds: ['pepinillos', 'tocineta'],
    });
    expect(lines).toHaveLength(1);
    expect(lines[0]?.quantity).toBe(2);
  });

  it('separa líneas con distinta nota o toppings', () => {
    let lines = addItem([], { productId: 'mc-borguir', variantId: 'default' });
    lines = addItem(lines, { productId: 'mc-borguir', variantId: 'default', note: 'sin cebolla' });
    lines = addItem(lines, {
      productId: 'mc-borguir',
      variantId: 'default',
      toppingIds: ['tocineta'],
    });
    expect(lines).toHaveLength(3);
  });

  it('la nota no distingue mayúsculas ni espacios', () => {
    expect(lineKey({ productId: 'a', variantId: 'b', note: ' Sin Cebolla ' })).toBe(
      lineKey({ productId: 'a', variantId: 'b', note: 'sin cebolla' }),
    );
  });

  it('elimina la línea al llegar a 0', () => {
    const lines = addItem([], { productId: 'glup-400', variantId: 'default' });
    expect(setQuantity(lines, lines[0]!.key, 0)).toEqual([]);
  });

  it('calcula precios con toppings desde el menú vigente', () => {
    let lines = addItem([], {
      productId: 'borguir-clasica',
      variantId: 'default',
      toppingIds: ['tocineta'],
      quantity: 2,
    });
    lines = addItem(lines, { productId: 'perro-especial', variantId: 'x2' });
    const priced = priceLines(lines, catalog);
    expect(priced[0]?.unitCents).toBe(320);
    expect(totalCents(priced)).toBe(320 * 2 + 500);
    expect(itemCount(priced)).toBe(3);
  });

  it('descarta líneas de productos que ya no existen', () => {
    const lines = addItem([], { productId: 'producto-retirado', variantId: 'default' });
    expect(priceLines(lines, catalog)).toEqual([]);
  });

  it('descarta líneas de productos agotados', () => {
    const lines = addItem([], { productId: 'mc-borguir', variantId: 'default' });
    const soldOut = {
      getTopping,
      getProduct: (id: string) => {
        const product = getProduct(id);
        return product && { ...product, soldOut: true };
      },
    };
    expect(priceLines(lines, catalog)).toHaveLength(1);
    expect(priceLines(lines, soldOut)).toEqual([]);
  });

  it('valida datos persistidos', () => {
    expect(
      isCartLine({
        key: 'k',
        productId: 'p',
        variantId: 'v',
        toppingIds: [],
        note: '',
        quantity: 1,
      }),
    ).toBe(true);
    expect(isCartLine({ productId: 'p' })).toBe(false);
    expect(isCartLine(null)).toBe(false);
  });
});
