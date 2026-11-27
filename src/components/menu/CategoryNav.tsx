import { useEffect, useRef, useState } from 'preact/hooks';

interface Props {
  categories: { id: string; name: string }[];
}

/**
 * Chips de categorías fijos al hacer scroll. Resalta la sección visible (scroll-spy) y
 * mantiene el chip activo dentro de la vista en móvil.
 */
export default function CategoryNav({ categories }: Props) {
  const [active, setActive] = useState(categories[0]?.id ?? '');
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const sections = categories
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: '-35% 0px -60% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [categories]);

  useEffect(() => {
    const chip = listRef.current?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    chip?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [active]);

  return (
    <nav aria-label="Categorías del menú">
      <ul ref={listRef} class="no-scrollbar flex gap-2 overflow-x-auto py-2.5">
        {categories.map((category) => {
          const current = category.id === active;
          return (
            <li key={category.id} class="shrink-0">
              <a
                href={`#${category.id}`}
                data-id={category.id}
                aria-current={current ? 'true' : undefined}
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
