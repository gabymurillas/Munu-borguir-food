import { atom } from 'nanostores';

/** Texto del buscador del menú. */
export const $searchQuery = atom('');

/** Producto abierto en la hoja de detalle (null = cerrada). */
export const $openProductId = atom<string | null>(null);

export const openProduct = (productId: string): void => $openProductId.set(productId);
export const closeProduct = (): void => $openProductId.set(null);
