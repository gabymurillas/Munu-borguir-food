import { describe, expect, it } from 'vitest';
import rawMenu from '@/data/menu.json';
import {
  addCategory,
  countChanges,
  lowestPrice,
  parsePrice,
  removeProduct,
  setSoldOut,
  slugify,
  uniqueId,
  upsertProduct,
} from '@/lib/admin/draft';
import { menuSchema, type MenuInput } from '@/lib/menu/schema';

const clone = (): MenuInput => structuredClone(rawMenu) as MenuInput;

describe('ids', () => {
  it('convierte nombres en ids válidos', () => {
    expect(slugify('Borguir Doble Ñandú!')).toBe('borguir-doble-nandu');
    expect(slugify('  ---  ')).toBe('');
  });

  it('evita ids repetidos', () => {
    expect(uniqueId('Mc Borguir', ['mc-borguir', 'mc-borguir-2'])).toBe('mc-borguir-3');
    expect(uniqueId('¡!', [])).toBe('producto');
  });
});

describe('parsePrice', () => {
  it('acepta coma, punto y signo de dólar', () => {
    expect(parsePrice('2,5')).toBe(2.5);
    expect(parsePrice('$ 3.75')).toBe(3.75);
    expect(parsePrice('4')).toBe(4);
  });

  it('rechaza valores inválidos', () => {
    for (const bad of ['', 'abc', '-1', '0', '1.234', '1,2,3']) {
      expect(parsePrice(bad)).toBeUndefined();
    }
  });
});

describe('borrador del menú', () => {
  it('cuenta productos agregados, editados y eliminados', () => {
    const published = clone();
    let draft = setSoldOut(published, 'mc-borguir', true);
    draft = removeProduct(draft, 'borguir-clasica');
    draft = upsertProduct(draft, { id: 'nueva', categoryId: 'perros', name: 'Nueva', price: 2 });
    expect(countChanges(published, draft)).toBe(3);
    expect(countChanges(published, setSoldOut(draft, 'mc-borguir', false))).toBe(2);
  });

  it('renombrar reemplaza el producto en su lugar', () => {
    const menu = clone();
    const index = menu.products.findIndex((p) => p.id === 'mc-borguir');
    const next = upsertProduct(
      menu,
      { ...menu.products[index]!, id: 'mc-borguir-xl', name: 'MC Borguir XL' },
      'mc-borguir',
    );
    expect(next.products).toHaveLength(menu.products.length);
    expect(next.products[index]?.id).toBe('mc-borguir-xl');
  });

  it('al eliminar un producto en promo, el menú sigue siendo válido', () => {
    const menu = clone();
    const promo = menu.promos.find((p) => p.kind === 'product');
    expect(promo?.kind).toBe('product');
    if (promo?.kind !== 'product') return;
    const next = removeProduct(menu, promo.productId);
    expect(menuSchema.safeParse(next).success).toBe(true);
  });

  it('calcula el precio más bajo', () => {
    const papas = clone().products.find((p) => p.id === 'papas-fritas')!;
    expect(lowestPrice(papas)).toBe(2.5);
  });
});

describe('categorías nuevas', () => {
  it('crea la categoría al final y el menú sigue siendo válido', () => {
    const { menu, id } = addCategory(clone(), '  Postres   caseros ', 'combo');
    expect(id).toBe('postres-caseros');
    expect(menu.categories.at(-1)).toEqual({ id, name: 'Postres caseros', icon: 'combo' });
    const withProduct = upsertProduct(menu, {
      id: 'quesillo',
      categoryId: id,
      name: 'Quesillo',
      price: 1.5,
    });
    expect(menuSchema.safeParse(withProduct).success).toBe(true);
    expect(countChanges(clone(), withProduct)).toBe(2);
  });

  it('no duplica una categoría que ya existe (aunque cambie mayúsculas o acentos)', () => {
    const base = clone();
    const existing = base.categories[0]!;
    const { menu, id } = addCategory(base, existing.name.toUpperCase(), 'burger');
    expect(id).toBe(existing.id);
    expect(menu.categories).toHaveLength(base.categories.length);
  });
});
