import { supabase } from './supabase';
import { toWebp } from './image';

/** Filas tal como están en la base (ver supabase/migrations). Precios en USD. */
export interface AdminCategory {
  id: string;
  name: string;
  description: string | null;
  icon: 'burger' | 'hotdog' | 'fries' | 'drink' | 'combo';
  layout: 'grid' | 'list';
  allow_toppings: boolean;
  visible: boolean;
  position: number;
}

export interface AdminVariant {
  id: string;
  label: string;
  price: number;
  position: number;
}

export interface AdminProduct {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  price: number | null;
  featured: boolean;
  badge: string | null;
  available: boolean;
  position: number;
  product_variants: AdminVariant[];
}

export interface AdminTopping {
  id: string;
  name: string;
  price: number;
  available: boolean;
  position: number;
}

export interface AdminPromo {
  kind: 'product' | 'category';
  product_id: string | null;
  category_id: string | null;
  eyebrow: string;
  title: string | null;
}

/** Fila de business_settings (horas como "HH:MM", días ISO 1 = lunes … 7 = domingo). */
export interface AdminBusiness {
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

export interface Catalog {
  categories: AdminCategory[];
  products: AdminProduct[];
  toppings: AdminTopping[];
  promos: AdminPromo[];
  business: AdminBusiness | null;
}

/** Datos para crear o reemplazar un producto completo (incluye sus variantes). */
export interface ProductDraft {
  id: string;
  category_id: string;
  name: string;
  description: string;
  image_url: string | null;
  price: number | null;
  featured: boolean;
  badge: string;
  available: boolean;
  variants: { id: string; label: string; price: number }[];
}

/** Mensajes de error de Supabase/Postgres traducidos a algo que el dueño entienda. */
function friendly(error: { message: string; code?: string }): Error {
  if (error.code === '42501' || /row-level security|permission denied/i.test(error.message)) {
    return new Error('Tu cuenta no tiene permiso para hacer cambios.');
  }
  if (error.code === '23503')
    return new Error('No se puede: hay otros datos que dependen de este.');
  if (error.code === '23505') return new Error('Ya existe un elemento con ese identificador.');
  if (error.code === '23514')
    return new Error('Algún dato no es válido (revisa precios y textos).');
  if (/fetch|network/i.test(error.message))
    return new Error('Sin conexión. Revisa tu internet e intenta de nuevo.');
  return new Error(error.message);
}

async function run<T>(
  promise: PromiseLike<{ data: T; error: { message: string; code?: string } | null }>,
) {
  const { data, error } = await promise;
  if (error) throw friendly(error);
  return data;
}

const toNumber = (value: number | string | null): number | null =>
  value === null ? null : Number(value);

export async function loadCatalog(): Promise<Catalog> {
  const [categories, products, toppings, promos, business] = await Promise.all([
    run(supabase.from('categories').select('*').order('position').order('name')),
    run(supabase.from('products').select('*, product_variants(*)').order('position').order('name')),
    run(supabase.from('toppings').select('*').order('position').order('name')),
    run(
      supabase
        .from('promos')
        .select('kind, product_id, category_id, eyebrow, title')
        .order('position'),
    ),
    run(supabase.from('business_settings').select('*').limit(1)),
  ]);
  const businessRow = (business as AdminBusiness[])[0];
  return {
    categories: categories as AdminCategory[],
    products: (products as AdminProduct[]).map((p) => ({
      ...p,
      price: toNumber(p.price),
      product_variants: [...p.product_variants]
        .map((v) => ({ ...v, price: Number(v.price) }))
        .sort((a, b) => a.position - b.position),
    })),
    toppings: (toppings as AdminTopping[]).map((t) => ({ ...t, price: Number(t.price) })),
    promos: promos as AdminPromo[],
    business: businessRow
      ? {
          ...businessRow,
          opens: businessRow.opens.slice(0, 5),
          closes: businessRow.closes.slice(0, 5),
        }
      : null,
  };
}

/** Guarda orden, cambios y eliminaciones de categorías en una sola transacción. */
export async function saveCategories(
  categories: AdminCategory[],
  removedIds: string[],
): Promise<void> {
  await run(supabase.rpc('save_categories', { items: categories, removed: removedIds }));
}

/** Reemplaza la lista completa de promos (el orden del arreglo es el de los banners). */
export async function savePromos(promos: AdminPromo[]): Promise<void> {
  await run(supabase.rpc('save_promos', { items: promos }));
}

export async function saveBusiness(business: AdminBusiness): Promise<void> {
  await run(supabase.from('business_settings').update(business).eq('id', true));
}

export type ProductPatch = { id: string } & Partial<
  Pick<AdminProduct, 'price' | 'available' | 'featured'>
>;

/** Cambios rápidos desde la lista (precio, disponible, destacado). */
export async function updateProducts(patches: ProductPatch[]): Promise<void> {
  await Promise.all(
    patches.map(({ id, ...changes }) =>
      run(supabase.from('products').update(changes).eq('id', id)),
    ),
  );
}

export async function saveProduct(draft: ProductDraft): Promise<void> {
  const multi = draft.variants.length >= 2;
  await run(
    supabase.rpc('save_product', {
      p: {
        ...draft,
        price: multi ? null : draft.price,
        variants: multi ? draft.variants : [],
      },
    }),
  );
}

export async function deleteProduct(product: AdminProduct): Promise<void> {
  await run(supabase.from('products').delete().eq('id', product.id));
  const path = storagePath(product.image_url);
  if (path) await supabase.storage.from(IMAGE_BUCKET).remove([path]); // limpieza; si falla no importa
}

export async function saveToppings(toppings: AdminTopping[], removedIds: string[]): Promise<void> {
  if (removedIds.length) await run(supabase.from('toppings').delete().in('id', removedIds));
  if (toppings.length) {
    await run(
      supabase.from('toppings').upsert(toppings.map((t, position) => ({ ...t, position }))),
    );
  }
}

// --- Fotos ----------------------------------------------------------------------
const IMAGE_BUCKET = 'product-images';

function storagePath(publicUrl: string | null): string | null {
  const marker = `/storage/v1/object/public/${IMAGE_BUCKET}/`;
  const index = publicUrl?.indexOf(marker) ?? -1;
  return publicUrl && index >= 0 ? publicUrl.slice(index + marker.length) : null;
}

/** Sube la foto optimizada y devuelve su URL pública. El nombre lleva fecha para evitar caché vieja. */
export async function uploadProductImage(productId: string, file: File): Promise<string> {
  const blob = await toWebp(file);
  const path = `products/${productId}-${Date.now()}.webp`;
  await run(
    supabase.storage
      .from(IMAGE_BUCKET)
      .upload(path, blob, { contentType: 'image/webp', upsert: false }),
  );
  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

// --- Publicación ---------------------------------------------------------------
export async function lastPublishedAt(): Promise<Date | null> {
  const rows = await run(
    supabase
      .from('publish_events')
      .select('requested_at')
      .order('requested_at', { ascending: false })
      .limit(1),
  );
  const first = (rows as { requested_at: string }[])[0];
  return first ? new Date(first.requested_at) : null;
}

/** Pide a Netlify regenerar el sitio (ver netlify/functions/publish.mts). */
export async function publishSite(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');
  const response = await fetch('/api/publish', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? 'No se pudo publicar. Intenta de nuevo en un momento.');
  }
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  const rows = await run(supabase.from('admins').select('user_id').limit(1));
  return (rows as unknown[]).length > 0;
}
