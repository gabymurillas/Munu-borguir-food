import { describe, expect, it } from 'vitest';
import rawMenu from '@/data/menu.json';
import { assertValidMenu, menuSchema } from '@/lib/menu/schema';
import { DEFAULT_VARIANT_ID, normalizeMenu } from '@/lib/menu/normalize';
import type { MenuInput } from '@/lib/menu/schema';

const clone = (): MenuInput => structuredClone(rawMenu) as MenuInput;

describe('src/data/menu.json', () => {
  it('cumple el esquema', () => {
    expect(() => assertValidMenu(rawMenu)).not.toThrow();
  });
});

describe('menuSchema', () => {
  it('rechaza productos con categoría inexistente', () => {
    const menu = clone();
    menu.products[0]!.categoryId = 'no-existe';
    expect(menuSchema.safeParse(menu).success).toBe(false);
  });

  it('rechaza ids duplicados', () => {
    const menu = clone();
    menu.products[1]!.id = menu.products[0]!.id;
    expect(menuSchema.safeParse(menu).success).toBe(false);
  });

  it('exige price o variants, no ambos', () => {
    const menu = clone();
    menu.products[0]!.variants = [
      { id: 'a', label: 'A', price: 1 },
      { id: 'b', label: 'B', price: 2 },
    ];
    expect(menuSchema.safeParse(menu).success).toBe(false);
  });

  it('rechaza promos que apuntan a productos inexistentes', () => {
    const menu = clone();
    menu.promos = [{ kind: 'product', productId: 'fantasma', eyebrow: 'X' }];
    expect(menuSchema.safeParse(menu).success).toBe(false);
  });

  it('da un mensaje legible al fallar', () => {
    const menu = clone();
    menu.products[0]!.categoryId = 'no-existe';
    expect(() => assertValidMenu(menu)).toThrow(/products\.0\.categoryId/);
  });
});

describe('normalizeMenu', () => {
  const menu = normalizeMenu(clone());

  it('convierte precios a centavos y crea una variante por defecto', () => {
    const clasica = menu.products.find((p) => p.id === 'borguir-clasica');
    expect(clasica?.variants).toEqual([{ id: DEFAULT_VARIANT_ID, label: '', priceCents: 280 }]);
  });

  it('usa grilla por defecto y respeta layout "list"', () => {
    const layout = (id: string) => menu.categories.find((c) => c.id === id)?.layout;
    expect(layout('hamburguesas')).toBe('grid');
    expect(layout('bebidas')).toBe('list');
  });

  it('mantiene variantes explícitas', () => {
    const papas = menu.products.find((p) => p.id === 'papas-fritas');
    expect(papas?.variants.map((v) => v.priceCents)).toEqual([250, 450]);
  });

  it('calcula el precio "desde" de las promos por categoría', () => {
    const promo = menu.promos.find((p) => p.kind === 'category');
    expect(promo?.kind === 'category' && promo.fromCents).toBe(380);
  });
});
