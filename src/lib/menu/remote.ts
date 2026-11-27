import type { Business } from '@/lib/business/schema';
import type { MenuInput } from './schema';

/**
 * Lee el menú desde Supabase (API REST de PostgREST) con la clave pública `anon`.
 * Solo se usa en build: el navegador del cliente nunca consulta la base de datos.
 */

interface CategoryRow {
  id: string;
  name: string;
  description: string | null;
  icon: MenuInput['categories'][number]['icon'];
  layout: 'grid' | 'list';
  allow_toppings: boolean;
  visible: boolean;
}

interface VariantRow {
  id: string;
  label: string;
  price: number | string;
  position: number;
}

interface ProductRow {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price: number | string | null;
  featured: boolean;
  badge: string | null;
  available: boolean;
  product_variants: VariantRow[];
}

interface ToppingRow {
  id: string;
  name: string;
  price: number | string;
  available: boolean;
}

interface PromoRow {
  kind: 'product' | 'category';
  product_id: string | null;
  category_id: string | null;
  eyebrow: string;
  title: string | null;
}

/** PostgREST devuelve `numeric` como texto: se convierte a número. */
const num = (value: number | string): number => Number(value);
const opt = <T>(value: T | null): T | undefined => value ?? undefined;

export function mapRowsToMenu(rows: {
  categories: CategoryRow[];
  products: ProductRow[];
  toppings: ToppingRow[];
  promos: PromoRow[];
}): MenuInput {
  return {
    categories: rows.categories.map((c) => ({
      id: c.id,
      name: c.name,
      description: opt(c.description),
      icon: c.icon,
      layout: c.layout,
      allowToppings: c.allow_toppings,
      visible: c.visible,
    })),
    products: rows.products.map((p) => {
      const variants = [...p.product_variants].sort((a, b) => a.position - b.position);
      const base = {
        id: p.id,
        categoryId: p.category_id,
        name: p.name,
        description: opt(p.description),
        image: opt(p.image_url),
        featured: p.featured,
        badge: opt(p.badge),
        available: p.available,
      };
      return variants.length >= 2
        ? {
            ...base,
            variants: variants.map((v) => ({ id: v.id, label: v.label, price: num(v.price) })),
          }
        : {
            ...base,
            price: p.price === null ? variants[0] && num(variants[0].price) : num(p.price),
          };
    }),
    toppings: rows.toppings.map((t) => ({
      id: t.id,
      name: t.name,
      price: num(t.price),
      available: t.available,
    })),
    promos: rows.promos.map((p) =>
      p.kind === 'product'
        ? { kind: 'product' as const, productId: p.product_id ?? '', eyebrow: p.eyebrow }
        : {
            kind: 'category' as const,
            categoryId: p.category_id ?? '',
            eyebrow: p.eyebrow,
            title: p.title ?? '',
          },
    ),
  };
}

export async function fetchMenuFromSupabase(
  url: string,
  anonKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<MenuInput> {
  const get = async <T>(path: string): Promise<T> => {
    const response = await fetchImpl(`${url.replace(/\/$/, '')}/rest/v1/${path}`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
    });
    if (!response.ok) {
      throw new Error(
        `Supabase respondió ${response.status} al leer "${path}": ${await response.text()}`,
      );
    }
    return (await response.json()) as T;
  };

  const [categories, products, toppings, promos] = await Promise.all([
    get<CategoryRow[]>('categories?select=*&order=position,name'),
    get<ProductRow[]>('products?select=*,product_variants(*)&order=position,name'),
    get<ToppingRow[]>('toppings?select=*&order=position,name'),
    get<PromoRow[]>('promos?select=*&order=position'),
  ]);

  return mapRowsToMenu({ categories, products, toppings, promos });
}

interface BusinessRow {
  whatsapp: string;
  opens: string;
  closes: string;
  open_days: number[];
  address_label: string;
  street: string;
  locality: string;
  region: string;
  pm_bank: string;
  pm_bank_code: string;
  pm_phone: string;
  pm_id_number: string;
}

/** Postgres devuelve `time` como "18:30:00": se recorta a "18:30". */
const hhmm = (value: string): string => value.slice(0, 5);

export function mapBusinessRow(row: BusinessRow): Business {
  return {
    whatsapp: row.whatsapp,
    opens: hhmm(row.opens),
    closes: hhmm(row.closes),
    openDays: [...row.open_days].sort((a, b) => a - b),
    address: {
      label: row.address_label,
      street: row.street,
      locality: row.locality,
      region: row.region,
    },
    pagoMovil: {
      bank: row.pm_bank,
      bankCode: row.pm_bank_code,
      phone: row.pm_phone,
      idNumber: row.pm_id_number,
    },
  };
}

export async function fetchBusinessFromSupabase(
  url: string,
  anonKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Business> {
  const response = await fetchImpl(
    `${url.replace(/\/$/, '')}/rest/v1/business_settings?select=*&limit=1`,
    {
      headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
    },
  );
  if (!response.ok) {
    throw new Error(
      `Supabase respondió ${response.status} al leer "business_settings": ${await response.text()}`,
    );
  }
  const [row] = (await response.json()) as BusinessRow[];
  if (!row)
    throw new Error('La tabla business_settings está vacía: ejecuta la migración de la fase 2.');
  return mapBusinessRow(row);
}
