import { describe, expect, it } from 'vitest';
import rawMenu from '@/data/menu.json';
import { buildChips, defaultSelection, POPULAR_CHIP_ID, selectionForHash } from '@/lib/menu/chips';
import { normalizeMenu } from '@/lib/menu/normalize';
import type { MenuInput } from '@/lib/menu/schema';

const menu = normalizeMenu(structuredClone(rawMenu) as MenuInput);
const chips = buildChips(menu);

describe('buildChips', () => {
  it('empieza por "Populares" cuando hay destacados', () => {
    expect(chips[0]?.id).toBe(POPULAR_CHIP_ID);
    expect(defaultSelection(chips).chipId).toBe(POPULAR_CHIP_ID);
  });

  it('junta las categorías con el mismo group en un solo chip', () => {
    const combos = chips.find((c) => c.label === 'Combos');
    expect(combos?.id).toBe('combos');
    expect(combos?.categories.map((c) => c.id)).toEqual([
      'combos',
      'combos-perros',
      'combos-hamburguesas',
      'combos-fries',
    ]);
    expect(chips.filter((c) => c.label === 'Combos')).toHaveLength(1);
  });

  it('cubre todas las categorías exactamente una vez', () => {
    const ids = chips.flatMap((c) => c.categories.map((cat) => cat.id));
    expect(ids.sort()).toEqual(menu.categories.map((c) => c.id).sort());
  });

  it('omite "Populares" si no hay destacados', () => {
    const sinDestacados = buildChips({
      ...menu,
      products: menu.products.map((p) => ({ ...p, featured: false })),
    });
    expect(sinDestacados[0]?.id).toBe('hamburguesas');
  });
});

describe('selectionForHash', () => {
  it('abre la subcategoría dentro de su grupo', () => {
    expect(selectionForHash(chips, '#combos-fries')).toEqual({
      chipId: 'combos',
      categoryId: 'combos-fries',
    });
  });

  it('acepta el id del chip', () => {
    expect(selectionForHash(chips, '#bebidas')).toEqual({
      chipId: 'bebidas',
      categoryId: 'bebidas',
    });
    expect(selectionForHash(chips, '#populares')).toEqual({ chipId: 'populares', categoryId: '' });
  });

  it('ignora hashes vacíos o desconocidos', () => {
    expect(selectionForHash(chips, '')).toBeUndefined();
    expect(selectionForHash(chips, '#contenido')).toBeUndefined();
  });
});
