import { useMemo, useState } from 'preact/hooks';
import { normalizeText } from '@/lib/text';
import { updateProducts, type Catalog, type ProductPatch } from '../api';
import PriceField from '../components/PriceField';
import SaveBar from '../components/SaveBar';
import Switch from '../components/Switch';
import { parsePrice, priceToInput } from '../format';
import { saveAndPublish } from '../state';

interface Draft {
  price?: string;
  available?: boolean;
}

interface Props {
  catalog: Catalog;
  onSaved: () => Promise<void>;
}

/** Lista de productos con edición rápida de precio y disponibilidad. */
export default function ProductsPage({ catalog, onSaved }: Props) {
  const [categoryId, setCategoryId] = useState(catalog.categories[0]?.id ?? '');
  const [query, setQuery] = useState('');
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [saving, setSaving] = useState(false);

  const terms = normalizeText(query).split(/\s+/).filter(Boolean);
  const searching = terms.length > 0;

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of catalog.products) map.set(p.category_id, (map.get(p.category_id) ?? 0) + 1);
    return map;
  }, [catalog.products]);

  const visible = catalog.products.filter((p) =>
    searching
      ? terms.every((t) => normalizeText(`${p.name} ${p.description ?? ''}`).includes(t))
      : p.category_id === categoryId,
  );

  const setDraft = (id: string, change: Draft) =>
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...change } }));

  // Solo cuentan los campos que realmente difieren del valor guardado.
  const patches: ProductPatch[] = catalog.products.flatMap((p) => {
    const draft = drafts[p.id];
    if (!draft) return [];
    const patch: ProductPatch = { id: p.id };
    if (draft.price !== undefined && draft.price !== priceToInput(p.price)) {
      const price = parsePrice(draft.price);
      patch.price = price ?? Number.NaN;
    }
    if (draft.available !== undefined && draft.available !== p.available)
      patch.available = draft.available;
    return Object.keys(patch).length > 1 ? [patch] : [];
  });
  const invalid = patches.some((p) => p.price !== undefined && Number.isNaN(p.price));

  const save = async () => {
    setSaving(true);
    const ok = await saveAndPublish(() => updateProducts(patches));
    if (ok) {
      await onSaved();
      setDrafts({});
    }
    setSaving(false);
  };

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-extrabold lg:text-3xl">Productos</h1>
          <p class="text-sm text-ink-muted">
            {catalog.products.length} productos · toca uno para editarlo completo
          </p>
        </div>
        <a
          href="#/productos/nuevo"
          class="hidden h-11 items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-extrabold lg:flex"
        >
          + Nuevo producto
        </a>
      </div>

      <label class="flex h-11.5 items-center gap-2.5 rounded-xl border-[1.5px] border-line bg-white px-3">
        <span class="sr-only">Buscar producto</span>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          class="text-ink-muted"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          placeholder="Buscar producto"
          value={query}
          onInput={(e) => setQuery(e.currentTarget.value)}
          class="h-full flex-1 border-0 bg-transparent text-base outline-none"
        />
      </label>

      {!searching && (
        <div
          role="tablist"
          aria-label="Categorías"
          class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0"
        >
          {catalog.categories.map((c) => {
            const active = c.id === categoryId;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryId(c.id)}
                class={`shrink-0 rounded-full px-3.5 py-2.5 text-[0.8125rem] whitespace-nowrap ${
                  active
                    ? 'bg-ink font-bold text-white'
                    : 'border border-line bg-white font-semibold'
                }`}
              >
                {c.name} · {counts.get(c.id) ?? 0}
              </button>
            );
          })}
        </div>
      )}

      <ul class="flex flex-col gap-2">
        {visible.length === 0 && (
          <li class="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">
            {searching
              ? 'Ningún producto coincide con la búsqueda.'
              : 'Esta categoría no tiene productos.'}
          </li>
        )}
        {visible.map((p) => {
          const draft = drafts[p.id] ?? {};
          const priceValue = draft.price ?? priceToInput(p.price);
          const available = draft.available ?? p.available;
          const priceChanged = draft.price !== undefined && draft.price !== priceToInput(p.price);
          const multi = p.product_variants.length >= 2;
          const meta = !available
            ? 'Agotado · se muestra sin poder pedirse'
            : priceChanged
              ? `Antes $${priceToInput(p.price)} · sin guardar`
              : multi
                ? p.product_variants.map((v) => `${v.label} $${v.price.toFixed(2)}`).join(' · ')
                : p.featured
                  ? 'Destacado en "Los más pedidos"'
                  : '';
          return (
            <li
              key={p.id}
              class={`flex items-center gap-2.5 rounded-2xl border-[1.5px] bg-white py-2.5 pr-1.5 pl-3 ${
                priceChanged || draft.available !== undefined ? 'border-brand' : 'border-line'
              } ${available ? '' : 'opacity-75'}`}
            >
              {p.image_url ? (
                <img
                  src={p.image_url}
                  alt=""
                  width={44}
                  height={44}
                  loading="lazy"
                  class="hidden size-11 shrink-0 rounded-lg object-cover sm:block"
                />
              ) : (
                <span
                  class="hidden size-11 shrink-0 rounded-lg bg-cream-deep sm:block"
                  aria-hidden="true"
                />
              )}
              <a
                href={`#/productos/${encodeURIComponent(p.id)}`}
                class="flex min-w-0 flex-1 flex-col gap-0.5 py-1"
              >
                <span class="flex items-center gap-1.5 text-sm font-bold">
                  <span class="truncate">{p.name}</span>
                  {!available && (
                    <span class="rounded bg-cream-deep px-1.5 py-0.5 text-[0.625rem] font-extrabold text-ink-muted">
                      AGOTADO
                    </span>
                  )}
                  {available && p.badge && (
                    <span class="rounded bg-ink px-1.5 py-0.5 text-[0.625rem] font-extrabold text-white uppercase">
                      {p.badge}
                    </span>
                  )}
                </span>
                {meta && <span class="truncate text-xs text-ink-muted">{meta}</span>}
              </a>
              {multi ? (
                <a
                  href={`#/productos/${encodeURIComponent(p.id)}`}
                  class="grid h-11 w-24 shrink-0 place-items-center rounded-xl border-[1.5px] border-line text-[0.8125rem] font-bold"
                >
                  {p.product_variants.length} precios ›
                </a>
              ) : (
                <PriceField
                  label={`Precio de ${p.name}`}
                  value={priceValue}
                  highlighted={priceChanged}
                  onInput={(value) => setDraft(p.id, { price: value })}
                />
              )}
              <Switch
                label={`Disponible: ${p.name}`}
                checked={available}
                onChange={(value) => setDraft(p.id, { available: value })}
              />
            </li>
          );
        })}
      </ul>

      {patches.length === 0 && (
        <a
          href="#/productos/nuevo"
          aria-label="Nuevo producto"
          class="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 grid size-14 place-items-center rounded-2xl bg-brand text-ink shadow-lift lg:hidden"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.6"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </a>
      )}

      <SaveBar
        count={patches.length}
        saving={saving}
        invalid={invalid}
        onDiscard={() => setDrafts({})}
        onSave={save}
      />
    </div>
  );
}
