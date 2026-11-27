import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { $searchQuery } from '@/stores/ui';

interface Props {
  categories: { id: string; name: string }[];
}

/** Distancia extra (px) bajo la barra fija para considerar que una sección "empezó". */
const ACTIVATION_GAP = 24;
/** Si el navegador no emite `scrollend`, se libera el bloqueo tras este tiempo. */
const SCROLL_LOCK_FALLBACK_MS = 1500;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Chips de categorías fijos al hacer scroll, con scroll-spy.
 *
 * - La categoría activa es la última sección cuyo inicio ya pasó bajo la barra; al llegar al
 *   final de la página se activa la última.
 * - El chip activo se centra moviendo SOLO la lista horizontalmente. Nunca se usa
 *   `scrollIntoView` en el chip: también desplaza la página e interrumpe el scroll en curso.
 * - Al hacer clic se fija el chip destino hasta que termina el desplazamiento, para que no
 *   "salte" por las categorías intermedias.
 */
export default function CategoryNav({ categories }: Props) {
  const [active, setActive] = useState(categories[0]?.id ?? '');
  const navRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const lockedRef = useRef(false);
  const releaseTimerRef = useRef<number | undefined>(undefined);

  const computeActive = useCallback((): string | undefined => {
    const navBottom = navRef.current?.getBoundingClientRect().bottom ?? 0;
    const threshold = navBottom + ACTIVATION_GAP;
    const sections = categories
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return undefined;

    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atBottom) return sections[sections.length - 1]?.id;

    let current = sections[0]?.id;
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= threshold) current = section.id;
      else break;
    }
    return current;
  }, [categories]);

  // Scroll-spy con un solo cálculo por frame.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (lockedRef.current) return;
      const next = computeActive();
      if (next) setActive(next);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [computeActive]);

  // Centra el chip activo dentro de la lista (solo eje horizontal).
  useEffect(() => {
    const list = listRef.current;
    const chip = list?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!list || !chip) return;
    const left = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2;
    list.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [active]);

  const handleClick = (event: MouseEvent, id: string) => {
    event.preventDefault();
    setActive(id);
    lockedRef.current = true;

    window.clearTimeout(releaseTimerRef.current);
    const release = () => {
      lockedRef.current = false;
      window.clearTimeout(releaseTimerRef.current);
      window.removeEventListener('scrollend', release);
    };
    window.addEventListener('scrollend', release, { once: true });
    releaseTimerRef.current = window.setTimeout(release, SCROLL_LOCK_FALLBACK_MS);

    // Con una búsqueda activa la sección puede estar oculta: se limpia y se espera al render.
    const searching = $searchQuery.get() !== '';
    if (searching) $searchQuery.set('');
    const scroll = () => {
      document
        .getElementById(id)
        ?.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      history.replaceState(null, '', `#${id}`);
    };
    if (searching) requestAnimationFrame(() => requestAnimationFrame(scroll));
    else scroll();
  };

  return (
    <nav ref={navRef} aria-label="Categorías del menú">
      <ul ref={listRef} class="no-scrollbar flex gap-2 overflow-x-auto py-2.5">
        {categories.map((category) => {
          const current = category.id === active;
          return (
            <li key={category.id} class="shrink-0">
              <a
                href={`#${category.id}`}
                data-id={category.id}
                aria-current={current ? 'true' : undefined}
                onClick={(e) => handleClick(e, category.id)}
                class={`block rounded-full px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                  current
                    ? 'bg-ink text-white'
                    : 'border border-line bg-white text-ink hover:border-ink'
                }`}
              >
                {category.name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
