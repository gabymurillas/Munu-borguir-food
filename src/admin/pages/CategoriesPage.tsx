import { useState } from 'preact/hooks';
import { saveCategories, type AdminCategory, type Catalog } from '../api';
import MoveButtons from '../components/MoveButtons';
import SaveBar from '../components/SaveBar';
import Switch from '../components/Switch';
import { move, uniqueSlug } from '../format';
import { saveAndPublish } from '../state';

type Row = AdminCategory & { isNew: boolean };

const ICONS: { value: AdminCategory['icon']; label: string }[] = [
  { value: 'burger', label: 'Hamburguesa' },
  { value: 'hotdog', label: 'Perro' },
  { value: 'fries', label: 'Papas' },
  { value: 'drink', label: 'Bebida' },
  { value: 'combo', label: 'Combo' },
];

const toRows = (categories: AdminCategory[]): Row[] =>
  categories.map((c) => ({ ...c, isNew: false }));
const field =
  'rounded-xl font-normal border-[1.5px] border-line bg-white px-3 text-base text-ink aria-[invalid=true]:border-danger';

export default function CategoriesPage({
  catalog,
  onSaved,
}: {
  catalog: Catalog;
  onSaved: () => Promise<void>;
}) {
  const [rows, setRows] = useState<Row[]>(() => toRows(catalog.categories));
  const [removed, setRemoved] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const productCount = (id: string) => catalog.products.filter((p) => p.category_id === id).length;
  const original = catalog.categories;
  const signature = (c: AdminCategory) =>
    [c.id, c.name, c.description ?? '', c.icon, c.layout, c.allow_toppings, c.visible].join('|');
  const changedCount =
    removed.length +
    rows.filter(
      (r, i) => r.isNew || original[i]?.id !== r.id || signature(original[i]) !== signature(r),
    ).length;
  const invalid = rows.some((r) => !r.name.trim());

  const update = (id: string, change: Partial<Row>) =>
    setRows((list) => list.map((r) => (r.id === id ? { ...r, ...change } : r)));

  const add = () =>
    setRows((list) => [
      ...list,
      {
        id: `nueva-${Date.now()}`,
        name: '',
        description: null,
        icon: 'burger',
        layout: 'grid',
        allow_toppings: false,
        visible: true,
        position: list.length,
        isNew: true,
      },
    ]);

  const remove = (row: Row) => {
    setRows((list) => list.filter((r) => r.id !== row.id));
    if (!row.isNew) setRemoved((list) => [...list, row.id]);
  };

  const save = async () => {
    setSaving(true);
    const taken = rows.filter((r) => !r.isNew).map((r) => r.id);
    const categories: AdminCategory[] = rows.map(({ isNew, ...c }, position) => {
      const id = isNew ? uniqueSlug(c.name, taken) : c.id;
      taken.push(id);
      return {
        ...c,
        id,
        name: c.name.trim(),
        description: c.description?.trim() || null,
        position,
      };
    });
    const ok = await saveAndPublish(() => saveCategories(categories, removed));
    if (ok) {
      await onSaved();
      setRemoved([]);
    }
    setSaving(false);
  };

  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="font-display text-2xl font-extrabold lg:text-3xl">Categorías</h1>
          <p class="text-sm text-ink-muted">El orden de aquí es el del menú y los chips</p>
        </div>
        <button
          type="button"
          onClick={add}
          class="h-11 rounded-xl bg-brand px-4 text-sm font-extrabold"
        >
          + Nueva categoría
        </button>
      </div>

      <ol class="flex flex-col gap-2.5">
        {rows.map((r, index) => {
          const count = r.isNew ? 0 : productCount(r.id);
          return (
            <li
              key={r.id}
              class={`flex gap-2 rounded-2xl border-[1.5px] bg-white p-3 ${r.isNew ? 'border-brand' : 'border-line'} ${r.visible ? '' : 'opacity-75'}`}
            >
              <MoveButtons
                index={index}
                total={rows.length}
                label={r.name || 'categoría'}
                onMove={(from, to) => setRows((list) => move(list, from, to))}
              />
              <div class="flex min-w-0 flex-1 flex-col gap-2.5">
                <div class="flex flex-wrap gap-2">
                  <label class="flex min-w-0 flex-[2_1_12rem] flex-col gap-1 text-xs font-bold">
                    Nombre
                    <input
                      type="text"
                      maxLength={60}
                      value={r.name}
                      onInput={(e) => update(r.id, { name: e.currentTarget.value })}
                      aria-invalid={!r.name.trim()}
                      class={`${field} h-11 font-semibold`}
                    />
                  </label>
                  <label class="flex min-w-0 flex-[3_1_14rem] flex-col gap-1 text-xs font-bold">
                    Descripción <span class="sr-only">(opcional)</span>
                    <input
                      type="text"
                      maxLength={200}
                      placeholder="Opcional"
                      value={r.description ?? ''}
                      onInput={(e) => update(r.id, { description: e.currentTarget.value })}
                      class={`${field} h-11`}
                    />
                  </label>
                </div>
                <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <label class="flex items-center gap-2 text-xs font-bold">
                    Ícono
                    <select
                      value={r.icon}
                      onChange={(e) =>
                        update(r.id, { icon: e.currentTarget.value as AdminCategory['icon'] })
                      }
                      class={`${field} h-11 text-sm`}
                    >
                      {ICONS.map((i) => (
                        <option key={i.value} value={i.value}>
                          {i.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div
                    role="radiogroup"
                    aria-label={`Formato de ${r.name || 'la categoría'}`}
                    class="inline-flex rounded-xl bg-cream-deep p-1"
                  >
                    {(['grid', 'list'] as const).map((layout) => (
                      <label
                        key={layout}
                        class={`grid h-9 cursor-pointer place-items-center rounded-lg px-3 text-xs font-bold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink ${r.layout === layout ? 'bg-ink text-white' : ''}`}
                      >
                        <input
                          type="radio"
                          class="sr-only"
                          name={`layout-${r.id}`}
                          checked={r.layout === layout}
                          onChange={() => update(r.id, { layout })}
                        />
                        {layout === 'grid' ? 'Tarjetas' : 'Lista'}
                      </label>
                    ))}
                  </div>
                  <span class="flex items-center text-xs font-bold">
                    Toppings{' '}
                    <Switch
                      label={`Permite toppings: ${r.name}`}
                      checked={r.allow_toppings}
                      onChange={(v) => update(r.id, { allow_toppings: v })}
                    />
                  </span>
                  <span class="flex items-center text-xs font-bold">
                    Visible{' '}
                    <Switch
                      label={`Visible: ${r.name}`}
                      checked={r.visible}
                      onChange={(v) => update(r.id, { visible: v })}
                    />
                  </span>
                  <span class="ml-auto flex items-center gap-2 text-xs text-ink-muted">
                    {count} {count === 1 ? 'producto' : 'productos'}
                    <button
                      type="button"
                      onClick={() => remove(r)}
                      disabled={count > 0}
                      title={
                        count > 0 ? 'Mueve u oculta sus productos antes de eliminarla' : undefined
                      }
                      aria-label={`Eliminar ${r.name || 'categoría'}`}
                      class="grid size-11 place-items-center text-danger disabled:opacity-30"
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
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p class="text-sm text-ink-muted">
        Una categoría con productos no se puede eliminar: muévelos a otra categoría o ocúltala.
      </p>

      <SaveBar
        count={changedCount}
        saving={saving}
        invalid={invalid}
        onDiscard={() => {
          setRows(toRows(catalog.categories));
          setRemoved([]);
        }}
        onSave={save}
      />
    </div>
  );
}
