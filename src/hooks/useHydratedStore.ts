import { useStore } from '@nanostores/preact';
import { useEffect, useState } from 'preact/hooks';
import type { ReadableAtom } from 'nanostores';

/** true después del primer render en el navegador. */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}

/**
 * Lee un store persistido en localStorage sin romper la hidratación: durante el render del
 * servidor y el primer render del cliente devuelve `fallback` (lo mismo que el HTML estático),
 * y luego el valor real.
 */
export function useHydratedStore<T>(store: ReadableAtom<T>, fallback: T): T {
  const value = useStore(store);
  return useHydrated() ? value : fallback;
}
