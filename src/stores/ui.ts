import { atom } from 'nanostores';
import { menu } from '@/lib/menu/catalog';
import { buildChips, defaultSelection, selectionForHash, type Selection } from '@/lib/menu/chips';

/** Texto del buscador del menú. */
export const $searchQuery = atom('');

/** Chips de la barra de categorías (calculados una vez a partir del menú). */
export const chips = buildChips(menu);

/** Chip y categoría que se están mostrando en el catálogo. */
export const $selection = atom<Selection>(defaultSelection(chips));

/** Id del ancla al inicio del catálogo (para volver arriba al cambiar de chip). */
export const CATALOG_ANCHOR_ID = 'menu';

/**
 * Los banners de promos solo se ven en el primer chip ("Populares") y sin búsqueda. En el resto,
 * los productos quedan justo bajo los chips sin tener que desplazar la página.
 * El atributo también lo fija un script inline al cargar, para no parpadear con un #hash.
 */
export const HIDE_PROMOS_ATTR = 'data-hide-promos';

if (typeof document !== 'undefined') {
  const syncPromos = () => {
    const show = $selection.get().chipId === chips[0]?.id && $searchQuery.get().trim() === '';
    document.documentElement.toggleAttribute(HIDE_PROMOS_ATTR, !show);
  };
  $selection.subscribe(syncPromos);
  $searchQuery.subscribe(syncPromos);
}

/**
 * Muestra un chip o una categoría. Limpia la búsqueda y actualiza el #hash sin saltos.
 *
 * La página NO se desplaza hacia abajo al tocar un chip. Solo si el usuario ya había bajado
 * más allá del inicio de la lista, se le devuelve (sin animación) al primer producto de la
 * nueva categoría, igual que al cambiar de pestaña en una app.
 */
export function select(next: Selection, { scroll = true } = {}): void {
  const anchor =
    typeof document === 'undefined' ? null : document.getElementById(CATALOG_ANCHOR_ID);
  // Se mide ANTES del cambio: ocultar las promos mueve el contenido.
  const padding = anchor
    ? parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
    : 0;
  const wasPastList = anchor ? anchor.getBoundingClientRect().top < padding - 1 : false;

  $selection.set(next);
  if ($searchQuery.get() !== '') $searchQuery.set('');
  if (typeof window === 'undefined') return;

  history.replaceState(null, '', `#${next.categoryId || next.chipId}`);
  if (!scroll || !anchor || !wasPastList) return;
  // Tras el render de la nueva lista, sin animación (evita el "jalón" de un scroll largo).
  requestAnimationFrame(() => anchor.scrollIntoView({ block: 'start', behavior: 'instant' }));
}

/** Aplica el #hash actual (enlaces de promos, enlaces compartidos). Devuelve si coincidió. */
export function selectFromHash(hash: string, options?: { scroll?: boolean }): boolean {
  const next = selectionForHash(chips, hash);
  if (next) select(next, options);
  return next !== undefined;
}

/** Producto abierto en la hoja de detalle (null = cerrada). */
export const $openProductId = atom<string | null>(null);

export const openProduct = (productId: string): void => $openProductId.set(productId);
export const closeProduct = (): void => $openProductId.set(null);
