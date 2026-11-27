import menuData from 'virtual:menu-data';
import { normalizeMenu } from './normalize';
import type { Category, Product, Topping } from './types';

/**
 * Menú listo para usar en páginas e islas. `virtual:menu-data` se resuelve en build
 * (Supabase o menu.json, ya validado con Zod: ver src/lib/menu/load.ts), así el navegador
 * recibe los datos incrustados y no descarga el validador.
 */
export const menu = normalizeMenu(menuData);

const productById = new Map(menu.products.map((p) => [p.id, p]));
const categoryById = new Map(menu.categories.map((c) => [c.id, c]));
const toppingById = new Map(menu.toppings.map((t) => [t.id, t]));

export const getProduct = (id: string): Product | undefined => productById.get(id);
export const getCategory = (id: string): Category | undefined => categoryById.get(id);
export const getTopping = (id: string): Topping | undefined => toppingById.get(id);

export const featuredProducts = (): Product[] =>
  menu.products.filter((p) => p.featured && p.available);

/** Toppings disponibles para un producto (dependen de su categoría). */
export const toppingsFor = (product: Product): Topping[] =>
  getCategory(product.categoryId)?.allowToppings ? menu.toppings : [];

/** Un producto requiere abrir el detalle si hay algo que elegir. */
/** Productos agotados no se pueden agregar al pedido. */
export const isOrderable = (product: Product): boolean => product.available;

export const needsOptions = (product: Product): boolean =>
  product.variants.length > 1 || toppingsFor(product).length > 0;

export const startingPriceCents = (product: Product): number =>
  Math.min(...product.variants.map((v) => v.priceCents));
