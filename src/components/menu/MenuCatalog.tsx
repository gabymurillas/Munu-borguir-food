import { useStore } from '@nanostores/preact';
import { useMemo } from 'preact/hooks';
import { featuredProducts, menu } from '@/lib/menu/catalog';
import type { Category, Product } from '@/lib/menu/types';
import { normalizeText } from '@/lib/text';
import { $searchQuery } from '@/stores/ui';
import ProductCard from './ProductCard';
import ProductRow from './ProductRow';

/** Categorías que se muestran como lista de filas en vez de grilla de tarjetas. */
const ROW_LAYOUT: ReadonlySet<Category['icon']> = new Set(['combo', 'drink']);
const isRowCategory = (category: Category) =>
  ROW_LAYOUT.has(category.icon) || category.id.startsWith('combos');

const searchIndex = new Map(
  menu.products.map((p) => [p.id, normalizeText(`${p.name} ${p.description ?? ''}`)]),
);

function matches(product: Product, terms: string[]): boolean {
  const haystack = searchIndex.get(product.id) ?? '';
  return terms.every((term) => haystack.includes(term));
}

export default function MenuCatalog() {
  const query = useStore($searchQuery);
  const terms = useMemo(() => normalizeText(query).split(/\s+/).filter(Boolean), [query]);
  const searching = terms.length > 0;

  const sections = useMemo(
    () =>
      menu.categories
        .map((category) => ({
          category,
          products: menu.products.filter(
            (p) => p.categoryId === category.id && (!searching || matches(p, terms)),
          ),
        }))
        .filter((section) => section.products.length > 0),
    [terms, searching],
  );

  const resultCount = sections.reduce((n, s) => n + s.products.length, 0);
  const featured = featuredProducts();

  return (
    <div class="flex flex-col gap-10">
      {searching && (
        <p class="text-sm font-semibold text-ink-muted" role="status">
          {resultCount === 0
            ? `No encontramos “${query.trim()}”. Prueba con otra palabra.`
            : `${resultCount} ${resultCount === 1 ? 'resultado' : 'resultados'} para “${query.trim()}”`}
        </p>
      )}

      {!searching && featured.length > 0 && (
        <section aria-labelledby="mas-pedidos" class="flex flex-col gap-3">
          <h2 id="mas-pedidos" class="font-display text-xl font-extrabold md:text-2xl">
            Los más pedidos
          </h2>
          <div class="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-4 md:overflow-visible md:px-0">
            {featured.map((product) => (
              <div key={product.id} class="w-40 shrink-0 snap-start md:w-auto">
                <ProductCard product={product} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      {sections.map(({ category, products }) => (
        <section
          key={category.id}
          id={category.id}
          aria-labelledby={`titulo-${category.id}`}
          class="flex scroll-mt-32 flex-col gap-3"
        >
          <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2
              id={`titulo-${category.id}`}
              class="font-display text-xl font-extrabold md:text-2xl"
            >
              {category.name}
            </h2>
            {category.description && <p class="text-sm text-ink-muted">{category.description}</p>}
          </div>

          {isRowCategory(category) ? (
            <div class="grid gap-2.5 md:grid-cols-2">
              {products.map((product) => (
                <ProductRow key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div class="grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] md:gap-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
