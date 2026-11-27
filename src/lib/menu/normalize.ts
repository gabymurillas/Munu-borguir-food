import { toCents } from '@/lib/money';
import type { MenuInput } from './schema';
import type { Category, Menu, Product, Promo } from './types';

export const DEFAULT_VARIANT_ID = 'default';

/**
 * Convierte el JSON editable en el modelo de la UI: precios a centavos y todo producto con
 * al menos una variante. Asume datos ya validados por `assertValidMenu`.
 */
export function normalizeMenu(input: MenuInput): Menu {
  // Categorías ocultas y toppings no disponibles se excluyen del menú publicado.
  const categories: Category[] = input.categories
    .filter((c) => c.visible !== false)
    .map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      icon: c.icon,
      allowToppings: c.allowToppings ?? false,
      layout: c.layout ?? 'grid',
    }));

  const visibleCategoryIds = new Set(categories.map((c) => c.id));

  const products: Product[] = input.products
    .filter((p) => visibleCategoryIds.has(p.categoryId))
    .map((p) => ({
      id: p.id,
      categoryId: p.categoryId,
      name: p.name,
      description: p.description,
      image: p.image,
      featured: p.featured ?? false,
      badge: p.badge,
      available: p.available ?? true,
      variants: p.variants
        ? p.variants.map((v) => ({ id: v.id, label: v.label, priceCents: toCents(v.price) }))
        : [{ id: DEFAULT_VARIANT_ID, label: '', priceCents: toCents(p.price ?? 0) }],
    }));

  const productById = new Map(products.map((p) => [p.id, p]));
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const promos: Promo[] = input.promos.flatMap((promo): Promo[] => {
    if (promo.kind === 'product') {
      const product = productById.get(promo.productId);
      // Un banner de un producto agotado u oculto no se muestra.
      return product?.available ? [{ kind: 'product', eyebrow: promo.eyebrow, product }] : [];
    }
    const category = categoryById.get(promo.categoryId);
    if (!category) return [];
    const prices = products
      .filter((p) => p.categoryId === category.id && p.available)
      .flatMap((p) => p.variants.map((v) => v.priceCents));
    return [
      {
        kind: 'category',
        eyebrow: promo.eyebrow,
        title: promo.title,
        category,
        fromCents: prices.length ? Math.min(...prices) : 0,
      },
    ];
  });

  return {
    categories,
    products,
    toppings: input.toppings
      .filter((t) => t.available !== false)
      .map((t) => ({ id: t.id, name: t.name, priceCents: toCents(t.price) })),
    promos,
  };
}
