import { useState } from 'preact/hooks';
import { saveToppings, type AdminTopping, type Catalog } from '../api';
import PriceField from '../components/PriceField';
import SaveBar from '../components/SaveBar';
import Switch from '../components/Switch';
import { parsePrice, priceToInput, uniqueSlug } from '../format';
import { saveAndPublish } from '../state';

interface Row {
  id: string;
  name: string;
  price: string;
  available: boolean;
  isNew: boolean;
}

const toRows = (toppings: AdminTopping[]): Row[] =>
  toppings.map((t) => ({
    id: t.id,
    name: t.name,
    price: priceToInput(t.price),
    available: t.available,
    isNew: false,
  }));

export default function ToppingsPage({
  catalog,
  onSaved,
}: {
  catalog: Catalog;
  onSaved: () => Promise<void>;
}) {
  const [rows, setRows] = useState<Row[]>(() => toRows(catalog.toppings));
  const [removed, setRemoved] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const original = new Map(catalog.toppings.map((t) => [t.id, t]));
  const changedCount =
    removed.length +
    rows.filter((r) => {
      const o = original.get(r.id);
      return (
        r.isNew ||
        !o ||
        o.name !== r.name ||
        priceToInput(o.price) !== r.price ||
        o.available !== r.available
      );
    }).length;
  const invalid = rows.some((r) => !r.name.trim() || parsePrice(r.price) === null);

  const update = (id: string, change: Partial<Row>) =>
    setRows((list) => list.map((r) => (r.id === id ? { ...r, ...change } : r)));

  const add = () =>
    setRows((list) => [
      ...list,
      { id: `nuevo-${Date.now()}`, name: '', price: '', available: true, isNew: true },
    ]);

  const remove = (row: Row) => {
    setRows((list) => list.filter((r) => r.id !== row.id));
    if (!row.isNew) setRemoved((list) => [...list, row.id]);
  };

  const discard = () => {
    setRows(toRows(catalog.toppings));
    setRemoved([]);
  };

  const save = async () => {
    setSaving(true);
    const taken = rows.filter((r) => !r.isNew).map((r) => r.id);
    const toppings: AdminTopping[] = rows.map((r, position) => {
      const id = r.isNew ? uniqueSlug(r.name, taken) : r.id;
      taken.push(id);
      return {
        id,
        name: r.name.trim(),
        price: parsePrice(r.price) ?? 0,
        available: r.available,
        position,
      };
    });
    const ok = await saveAndPublish(() => saveToppings(toppings, removed));
    if (ok) {
      await onSaved();
      setRemoved([]);
    }
    setSaving(false);
  };

  const withToppings = catalog.categories.filter((c) => c.allow_toppings).map((c) => c.name);

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-extrabold lg:text-3xl">Toppings</h1>
          <p class="text-sm text-ink-muted">Extras que el cliente puede sumar a su pedido</p>
        </div>
        <button
          type="button"
          onClick={add}
          class="h-11 rounded-xl bg-brand px-4 text-sm font-extrabold"
        >
          + Nuevo topping
        </button>
      </div>

      <div class="flex flex-col gap-4 lg:flex-row lg:items-start">
        <ul class="flex flex-1 flex-col gap-2">
          {rows.map((r) => (
            <li
              key={r.id}
              class={`flex flex-wrap items-center gap-2 rounded-2xl border-[1.5px] bg-white py-2 pr-1 pl-3 ${r.isNew ? 'border-brand' : 'border-line'}`}
            >
              <label class="min-w-0 basis-full pr-2 sm:basis-auto sm:flex-1 sm:pr-0">
                <span class="sr-only">Nombre del topping</span>
                <input
                  type="text"
                  maxLength={60}
                  placeholder="Nombre del topping"
                  value={r.name}
                  onInput={(e) => update(r.id, { name: e.currentTarget.value })}
                  aria-invalid={!r.name.trim()}
                  class="h-11 w-full rounded-xl border-[1.5px] border-line px-2.5 text-[0.9375rem] font-semibold aria-[invalid=true]:border-danger"
                />
              </label>
              <PriceField
                label={`Precio de ${r.name || 'topping'}`}
                value={r.price}
                onInput={(price) => update(r.id, { price })}
              />
              <Switch
                label={`Disponible: ${r.name || 'topping'}`}
                checked={r.available}
                onChange={(available) => update(r.id, { available })}
              />
              <button
                type="button"
                aria-label={`Eliminar ${r.name || 'topping'}`}
                onClick={() => remove(r)}
                class="grid size-11 shrink-0 place-items-center text-danger"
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
              Sin toppings.
            </li>
          )}
        </ul>

        <aside class="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 lg:w-72">
          <h2 class="font-display text-base font-extrabold">¿Dónde se ofrecen?</h2>
          <p class="text-sm text-ink-muted">En las categorías con toppings activados:</p>
          <div class="flex flex-wrap gap-1.5">
            {withToppings.length ? (
              withToppings.map((n) => (
                <span key={n} class="rounded-full bg-cream-deep px-2.5 py-1.5 text-xs font-bold">
                  {n}
                </span>
              ))
            ) : (
              <span class="text-sm">Ninguna</span>
            )}
          </div>
          <p class="text-sm text-ink-muted">
            Un topping apagado deja de aparecer en el menú, sin borrarse.
          </p>
        </aside>
      </div>

      <SaveBar
        count={changedCount}
        saving={saving}
        invalid={invalid}
        onDiscard={discard}
        onSave={save}
      />
    </div>
  );
}
