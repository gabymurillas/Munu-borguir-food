import { useStore } from '@nanostores/preact';
import { useEffect, useMemo } from 'preact/hooks';
import { featuredProducts, menu } from '@/lib/menu/catalog';
import { POPULAR_CHIP_ID } from '@/lib/menu/chips';
import type { Category, Product } from '@/lib/menu/types';
import { normalizeText } from '@/lib/text';
import {
  $searchQuery,
  $selection,
  CATALOG_ANCHOR_ID,
  chips,
  select,
  selectFromHash,
} from '@/stores/ui';
import ProductCard from './ProductCard';
import ProductRow from './ProductRow';

const searchIndex = new Map(
  menu.products.map((p) => [p.id, normalizeText(`${p.name} ${p.description ?? ''}`)]),
);

function matches(product: Product, terms: string[]): boolean {
  const haystack = searchIndex.get(product.id) ?? '';
  return terms.every((term) => haystack.includes(term));
}

const productsOf = (categoryId: string) => menu.products.filter((p) => p.categoryId === categoryId);

function ProductList({ layout, products }: { layout: Category['layout']; products: Product[] }) {
  return layout === 'list' ? (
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
  );
}

function SectionTitle({
  id,
  title,
  description,
}: {
  id: string;
  title: string;
  description?: string;
}) {
  return (
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 id={id} class="font-display text-xl font-extrabold md:text-2xl">
        {title}
      </h2>
      {description && <p class="text-sm text-ink-muted">{description}</p>}
    </div>
  );
}

/** Resultados de búsqueda: de todo el menú, agrupados por categoría. */
function SearchResults({ query, terms }: { query: string; terms: string[] }) {
  const sections = menu.categories
    .map((category) => ({
      category,
      products: productsOf(category.id).filter((p) => matches(p, terms)),
    }))
    .filter((s) => s.products.length > 0);
  const count = sections.reduce((n, s) => n + s.products.length, 0);

  return (
    <div class="flex flex-col gap-8">
      <p class="text-sm font-semibold text-ink-muted" role="status">
        {count === 0
          ? `No encontramos “${query.trim()}”. Prueba con otra palabra.`
          : `${count} ${count === 1 ? 'resultado' : 'resultados'} para “${query.trim()}”`}
      </p>
      {sections.map(({ category, products }) => (
        <section
          key={category.id}
          aria-labelledby={`res-${category.id}`}
          class="flex flex-col gap-3"
        >
          <SectionTitle id={`res-${category.id}`} title={category.name} />
          <ProductList layout={category.layout} products={products} />
        </section>
      ))}
    </div>
  );
}

export default function MenuCatalog() {
  const query = useStore($searchQuery);
  const selection = useStore($selection);
  const terms = useMemo(() => normalizeText(query).split(/\s+/).filter(Boolean), [query]);

  // El #hash abre un chip o categoría: banners de promos y enlaces compartidos (/#combos-fries).
  useEffect(() => {
    selectFromHash(location.hash, { scroll: false });
    const onHashChange = () => selectFromHash(location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const chip = chips.find((c) => c.id === selection.chipId) ?? chips[0];
  const category =
    chip?.categories.find((c) => c.id === selection.categoryId) ?? chip?.categories[0];
  const grouped = (chip?.categories.length ?? 0) > 1;

  let content;
  if (terms.length > 0) {
    content = <SearchResults query={query} terms={terms} />;
  } else if (chip?.id === POPULAR_CHIP_ID) {
    content = (
      <section aria-labelledby="titulo-populares" class="flex flex-col gap-3">
        <SectionTitle id="titulo-populares" title="Los más pedidos" />
        <ProductList layout="grid" products={featuredProducts()} />
      </section>
    );
  } else if (chip && category) {
    content = (
      <section aria-labelledby="titulo-categoria" class="flex flex-col gap-4">
        {grouped && (
          <div
            role="group"
            aria-label={`Tipos de ${chip.label.toLowerCase()}`}
            class="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
          >
            {chip.categories.map((c) => {
              const current = c.id === category.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={current}
                  onClick={() => select({ chipId: chip.id, categoryId: c.id })}
                  class={`flex min-h-11 shrink-0 items-center rounded-xl px-3.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                    current ? 'bg-brand text-ink' : 'bg-cream-deep text-ink-muted hover:text-ink'
                  }`}
                >
                  {c.name}
                  <span class="ml-1.5 text-xs opacity-70">{productsOf(c.id).length}</span>
                </button>
              );
            })}
          </div>
        )}
        <SectionTitle
          id="titulo-categoria"
          title={category.name}
          description={category.description}
        />
        <ProductList layout={category.layout} products={productsOf(category.id)} />
      </section>
    );
  }

  return (
    <div id={CATALOG_ANCHOR_ID} class="flex flex-col gap-8">
      {content}
    </div>
  );
}
