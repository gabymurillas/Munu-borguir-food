/** Modelo normalizado del menú que consume la UI. Todos los montos van en centavos de USD. */

export type CategoryIcon = 'burger' | 'hotdog' | 'fries' | 'drink' | 'combo';

export interface Category {
  id: string;
  name: string;
  description?: string;
  icon: CategoryIcon;
  allowToppings: boolean;
  layout: 'grid' | 'list';
  /** Nombre del chip que agrupa varias categorías (ej. "Combos"). */
  group?: string;
}

export interface Variant {
  id: string;
  /** Vacío cuando el producto tiene un único precio. */
  label: string;
  priceCents: number;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
  image?: string;
  variants: Variant[];
  featured: boolean;
  badge?: string;
  soldOut: boolean;
}

export interface Topping {
  id: string;
  name: string;
  priceCents: number;
}

export type Promo =
  | { kind: 'product'; eyebrow: string; product: Product }
  | { kind: 'category'; eyebrow: string; title: string; category: Category; fromCents: number };

export interface Menu {
  categories: Category[];
  products: Product[];
  toppings: Topping[];
  promos: Promo[];
}
