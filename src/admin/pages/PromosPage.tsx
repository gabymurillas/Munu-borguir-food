import { useState } from 'preact/hooks';
import { savePromos, type AdminPromo, type Catalog } from '../api';
import MoveButtons from '../components/MoveButtons';
import SaveBar from '../components/SaveBar';
import { move } from '../format';
import { saveAndPublish } from '../state';

type Row = AdminPromo & { key: number };
let rowKey = 0;
const toRows = (promos: AdminPromo[]): Row[] => promos.map((p) => ({ ...p, key: ++rowKey }));
const field =
  'h-11 w-full rounded-xl font-normal border-[1.5px] border-line bg-white px-2.5 text-sm text-ink aria-[invalid=true]:border-danger';

const ref = (value: number) => `REF ${value.toFixed(2)}`;

export default function PromosPage({
  catalog,
  onSaved,
}: {
  catalog: Catalog;
  onSaved: () => Promise<void>;
}) {
  const [rows, setRows] = useState<Row[]>(() => toRows(catalog.promos));
  const [saving, setSaving] = useState(false);

  const product = (id: string | null) => catalog.products.find((p) => p.id === id);
  const minPrice = (categoryId: string | null) => {
    const prices = catalog.products
      .filter((p) => p.category_id === categoryId && p.available)
      .flatMap((p) =>
        p.product_variants.length >= 2 ? p.product_variants.map((v) => v.price) : [p.price ?? 0],
      );
    return prices.length ? Math.min(...prices) : 0;
  };

  const strip = ({ key: _key, ...promo }: Row): AdminPromo => promo;
  const dirty = JSON.stringify(rows.map(strip)) !== JSON.stringify(catalog.promos);
  const isInvalid = (r: Row) =>
    !r.eyebrow.trim() ||
    (r.kind === 'product' ? !r.product_id : !r.category_id || !r.title?.trim());
  const invalid = rows.some(isInvalid);

  const update = (key: number, change: Partial<Row>) =>
    setRows((list) => list.map((r) => (r.key === key ? { ...r, ...change } : r)));

  const add = () =>
    setRows((list) => [
      ...list,
      {
        key: ++rowKey,
        kind: 'product',
        product_id: catalog.products[0]?.id ?? null,
        category_id: null,
        eyebrow: '',
        title: null,
      },
    ]);

  const save = async () => {
    setSaving(true);
    const promos = rows.map((r) => {
      const { kind, eyebrow, title } = strip(r);
      return kind === 'product'
        ? {
            kind,
            product_id: r.product_id,
            category_id: null,
            eyebrow: eyebrow.trim(),
            title: null,
          }
        : {
            kind,
            product_id: null,
            category_id: r.category_id,
            eyebrow: eyebrow.trim(),
            title: title?.trim() ?? '',
          };
    });
    if (await saveAndPublish(() => savePromos(promos))) await onSaved();
    setSaving(false);
  };

  // Vista previa: mismo orden y estructura que los banners del menú.
  const preview = rows.map((r) => {
    if (r.kind === 'product') {
      const p = product(r.product_id);
      const price = p
        ? p.product_variants.length >= 2
          ? Math.min(...p.product_variants.map((v) => v.price))
          : (p.price ?? 0)
        : 0;
      return {
        key: r.key,
        eyebrow: r.eyebrow || 'Etiqueta',
        title: p?.description || p?.name || 'Elige un producto',
        price: ref(price),
        hidden: p ? !p.available : false,
      };
    }
    return {
      key: r.key,
      eyebrow: r.eyebrow || 'Etiqueta',
      title: r.title || 'Escribe un título',
      price: `desde ${ref(minPrice(r.category_id))}`,
      hidden: false,
    };
  });
  const [hero, ...secondary] = preview;

  return (
    <div class="flex flex-col gap-5">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-extrabold lg:text-3xl">Promos</h1>
          <p class="text-sm text-ink-muted">
            Banners al inicio del menú. El primero es el principal.
          </p>
        </div>
        <button
          type="button"
          onClick={add}
          class="h-11 rounded-xl bg-brand px-4 text-sm font-extrabold"
        >
          + Nueva promo
        </button>
      </div>

      {hero && (
        <section aria-label="Vista previa" class="flex flex-col gap-2">
          <span class="text-xs font-extrabold tracking-wider text-ink-muted uppercase">
            Vista previa
          </span>
          <div class="flex flex-col gap-3 md:flex-row">
            <div
              class={`flex flex-col gap-2 rounded-3xl bg-ink p-5 md:basis-2/3 ${hero.hidden ? 'opacity-50' : ''}`}
            >
              <span class="self-start rounded-md bg-brand px-2 py-1 text-[0.6875rem] font-extrabold text-ink uppercase">
                {hero.eyebrow}
              </span>
              <span class="font-display text-xl leading-tight font-extrabold text-white">
                {hero.title}
              </span>
              <span class="font-display text-xl font-extrabold text-brand">{hero.price}</span>
            </div>
            {secondary.length > 0 && (
              <div class="grid grid-cols-2 gap-3 md:basis-1/3 md:grid-cols-1">
                {secondary.map((p, i) => (
                  <div
                    key={p.key}
                    class={`flex flex-col gap-1 rounded-3xl p-4 ${i % 2 === 0 ? 'bg-brand' : 'border border-line bg-white'} ${p.hidden ? 'opacity-50' : ''}`}
                  >
                    <span class="text-[0.6875rem] font-extrabold uppercase">{p.eyebrow}</span>
                    <span class="font-display text-sm leading-snug font-extrabold">{p.title}</span>
                    <span class="font-display font-extrabold">{p.price}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          {preview.some((p) => p.hidden) && (
            <p class="text-xs text-ink-muted">
              Las promos de productos agotados se ocultan del menú hasta que vuelvan a estar
              disponibles.
            </p>
          )}
        </section>
      )}

      <ol class="flex flex-col gap-2.5">
        {rows.map((r, index) => (
          <li key={r.key} class="flex gap-2 rounded-2xl border border-line bg-white p-3">
            <MoveButtons
              index={index}
              total={rows.length}
              label={r.eyebrow || `promo ${index + 1}`}
              onMove={(from, to) => setRows((list) => move(list, from, to))}
            />
            <div class="grid min-w-0 flex-1 gap-2.5 sm:grid-cols-2">
              <span class="col-span-full flex items-center gap-2 text-xs font-extrabold text-ink-muted uppercase">
                <span class="grid size-6 place-items-center rounded-md bg-ink text-white">
                  {index + 1}
                </span>
                {index === 0 ? 'Banner principal' : 'Banner secundario'}
              </span>
              <label class="flex flex-col gap-1 text-xs font-bold">
                Tipo
                <select
                  value={r.kind}
                  onChange={(e) => {
                    const kind = e.currentTarget.value as AdminPromo['kind'];
                    update(
                      r.key,
                      kind === 'product'
                        ? {
                            kind,
                            product_id: catalog.products[0]?.id ?? null,
                            category_id: null,
                            title: null,
                          }
                        : {
                            kind,
                            category_id: catalog.categories[0]?.id ?? null,
                            product_id: null,
                            title: r.title ?? '',
                          },
                    );
                  }}
                  class={field}
                >
                  <option value="product">Producto</option>
                  <option value="category">Categoría</option>
                </select>
              </label>
              <label class="flex flex-col gap-1 text-xs font-bold">
                {r.kind === 'product' ? 'Producto' : 'Categoría'}
                {r.kind === 'product' ? (
                  <select
                    value={r.product_id ?? ''}
                    onChange={(e) => update(r.key, { product_id: e.currentTarget.value })}
                    class={field}
                  >
                    {catalog.categories.map((c) => (
                      <optgroup key={c.id} label={c.name}>
                        {catalog.products
                          .filter((p) => p.category_id === c.id)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                ) : (
                  <select
                    value={r.category_id ?? ''}
                    onChange={(e) => update(r.key, { category_id: e.currentTarget.value })}
                    class={field}
                  >
                    {catalog.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </label>
              <label class="flex flex-col gap-1 text-xs font-bold">
                Etiqueta superior
                <input
                  type="text"
                  maxLength={40}
                  placeholder="Ej: Combos Borguir's"
                  value={r.eyebrow}
                  onInput={(e) => update(r.key, { eyebrow: e.currentTarget.value })}
                  aria-invalid={!r.eyebrow.trim()}
                  class={field}
                />
              </label>
              <label class="flex flex-col gap-1 text-xs font-bold">
                {r.kind === 'product' ? 'Título · usa la descripción del producto' : 'Título'}
                <input
                  type="text"
                  maxLength={120}
                  disabled={r.kind === 'product'}
                  placeholder={
                    r.kind === 'product' ? 'Automático' : 'Ej: Tu Borguir favorita con papas'
                  }
                  value={r.title ?? ''}
                  onInput={(e) => update(r.key, { title: e.currentTarget.value })}
                  aria-invalid={r.kind === 'category' && !r.title?.trim()}
                  class={`${field} disabled:bg-cream`}
                />
              </label>
            </div>
            <button
              type="button"
              aria-label={`Quitar promo ${index + 1}`}
              onClick={() => setRows((list) => list.filter((x) => x.key !== r.key))}
              class="grid size-11 shrink-0 place-items-center self-start text-danger"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
              </svg>
            </button>
          </li>
        ))}
        {rows.length === 0 && (
          <li class="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">
            Sin promos: el menú empieza directo en los productos.
          </li>
        )}
      </ol>
      <p class="text-sm text-ink-muted">
        El precio del banner sale del producto (o el más bajo de la categoría): al cambiar un
        precio, la promo se actualiza sola.
      </p>

      <SaveBar
        count={dirty ? 1 : 0}
        saving={saving}
        invalid={invalid}
        onDiscard={() => setRows(toRows(catalog.promos))}
        onSave={save}
      />
    </div>
  );
}
