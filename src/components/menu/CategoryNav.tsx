import { useStore } from '@nanostores/preact';
import { useEffect, useRef } from 'preact/hooks';
import { $searchQuery, $selection, chips, select } from '@/stores/ui';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Chips de categorías fijos arriba. Cada chip FILTRA el catálogo (solo se ve esa categoría),
 * así el cliente no tiene que recorrer todo el menú para encontrar lo que busca.
 *
 * - El chip activo se centra moviendo SOLO la lista horizontalmente (nunca `scrollIntoView`
 *   en el chip, que también movería la página).
 * - El #hash de la URL lo aplica `MenuCatalog` (se hidrata primero).
 */
export default function CategoryNav() {
  const selection = useStore($selection);
  const searching = useStore($searchQuery).trim() !== '';
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const chip = list?.querySelector<HTMLElement>(`[data-id="${selection.chipId}"]`);
    if (!list || !chip) return;
    const left = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2;
    list.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [selection.chipId]);

  return (
    <nav aria-label="Categorías del menú">
      <ul ref={listRef} class="no-scrollbar flex gap-2 overflow-x-auto py-2.5">
        {chips.map((chip) => {
          // Mientras se busca, los resultados son de todo el menú: ningún chip queda marcado.
          const current = !searching && chip.id === selection.chipId;
          return (
            <li key={chip.id} class="shrink-0">
              <button
                type="button"
                data-id={chip.id}
                aria-pressed={current}
                onClick={() =>
                  select({ chipId: chip.id, categoryId: chip.categories[0]?.id ?? '' })
                }
                class={`flex min-h-11 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                  current
                    ? 'bg-ink text-white'
                    : 'border border-line bg-white text-ink hover:border-ink'
                }`}
              >
                {chip.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
