import { useEffect, useMemo, useState } from 'preact/hooks';
import FoodIcon from '@/components/icons/FoodIcon';
import UiIcon from '@/components/icons/UiIcon';
import {
  addCategory,
  countChanges,
  lowestPrice,
  removeProduct,
  setSoldOut,
  upsertProduct,
  type ProductInput,
} from '@/lib/admin/draft';
import type { MenuInput } from '@/lib/menu/schema';
import { normalizeText } from '@/lib/text';
import { api, ApiError, type PendingImage } from './api';
import LoginForm from './LoginForm';
import ProductEditor, { type NewCategory, type NewPhoto } from './ProductEditor';
import Switch from './Switch';

const DRAFT_KEY = 'bf-admin-draft';
const ALL = 'todos';
const SOLD_OUT = 'agotados';

type Phase =
  | { kind: 'checking' }
  | { kind: 'login' }
  | { kind: 'ready'; name: string }
  | { kind: 'error'; message: string };

export default function AdminApp() {
  const [phase, setPhase] = useState<Phase>({ kind: 'checking' });

  useEffect(() => {
    api
      .session()
      .then(({ name }) => setPhase({ kind: 'ready', name }))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) setPhase({ kind: 'login' });
        else setPhase({ kind: 'error', message: err instanceof Error ? err.message : String(err) });
      });
  }, []);

  if (phase.kind === 'checking') {
    return <p class="py-20 text-center text-sm font-semibold text-ink-muted">Cargando…</p>;
  }
  if (phase.kind === 'error') {
    return (
      <div
        role="alert"
        class="mx-auto max-w-md rounded-3xl border border-line bg-white p-6 text-center"
      >
        <p class="font-display text-lg font-extrabold">El panel no está disponible</p>
        <p class="mt-1 text-sm text-ink-muted">{phase.message}</p>
      </div>
    );
  }
  if (phase.kind === 'login') {
    return <LoginForm onSuccess={(name) => setPhase({ kind: 'ready', name })} />;
  }
  return <Dashboard name={phase.name} onLogout={() => setPhase({ kind: 'login' })} />;
}

// --- Panel ---------------------------------------------------------------------------------

interface SavedDraft {
  version: string;
  draft: MenuInput;
  images: PendingImage[];
}

function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat('es-VE', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: 'America/Caracas',
    }).format(new Date()),
  );
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

const money = (value: number) => `$${value.toFixed(2)}`;

function Thumb({ src, icon }: { src?: string; icon: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        class="size-14 rounded-xl object-cover md:size-16"
      />
    );
  }
  return (
    <div class="grid size-14 place-items-center rounded-xl bg-cream-deep text-ink/50 md:size-16">
      <FoodIcon name={icon as 'burger'} size={28} strokeWidth={1.8} />
    </div>
  );
}

function Dashboard({ name, onLogout }: { name: string; onLogout: () => void }) {
  const [published, setPublished] = useState<MenuInput>();
  const [version, setVersion] = useState('');
  const [draft, setDraft] = useState<MenuInput>();
  const [images, setImages] = useState<PendingImage[]>([]);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState(ALL);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{ product?: ProductInput } | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);

  const load = () => {
    setLoadError('');
    api
      .loadMenu()
      .then(({ menu, version }) => {
        setPublished(menu);
        setVersion(version);
        let saved: SavedDraft | undefined;
        try {
          saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') ?? undefined;
        } catch {
          saved = undefined;
        }
        if (saved && saved.version === version) {
          setDraft(saved.draft);
          setImages(saved.images);
        } else {
          setDraft(menu);
          setImages([]);
        }
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) onLogout();
        else setLoadError(err instanceof Error ? err.message : String(err));
      });
  };
  useEffect(load, []);

  // Guarda el borrador para no perder cambios si se cierra la pestaña.
  useEffect(() => {
    if (!draft || !published) return;
    try {
      if (countChanges(published, draft) === 0) localStorage.removeItem(DRAFT_KEY);
      else localStorage.setItem(DRAFT_KEY, JSON.stringify({ version, draft, images }));
    } catch {
      /* almacenamiento lleno: el borrador sigue en memoria */
    }
  }, [draft, images, published, version]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const changes = draft && published ? countChanges(published, draft) : 0;

  // Avisa antes de salir con cambios sin publicar.
  useEffect(() => {
    if (changes === 0) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changes]);

  const categoryById = useMemo(
    () => new Map((draft?.categories ?? []).map((c) => [c.id, c])),
    [draft],
  );

  const visible = useMemo(() => {
    if (!draft) return [];
    const terms = normalizeText(query).split(/\s+/).filter(Boolean);
    return draft.products.filter((p) => {
      if (filter === SOLD_OUT && !p.soldOut) return false;
      if (filter !== ALL && filter !== SOLD_OUT && p.categoryId !== filter) return false;
      const haystack = normalizeText(`${p.name} ${p.description ?? ''}`);
      return terms.every((t) => haystack.includes(t));
    });
  }, [draft, filter, query]);

  if (loadError) {
    return (
      <div
        role="alert"
        class="mx-auto max-w-md rounded-3xl border border-line bg-white p-6 text-center"
      >
        <p class="font-display text-lg font-extrabold">No se pudo cargar el menú</p>
        <p class="mt-1 text-sm text-ink-muted">{loadError}</p>
        <button
          type="button"
          onClick={load}
          class="mt-4 h-11 rounded-xl bg-ink px-5 text-sm font-bold text-white"
        >
          Reintentar
        </button>
      </div>
    );
  }
  if (!draft || !published) {
    return <p class="py-20 text-center text-sm font-semibold text-ink-muted">Cargando el menú…</p>;
  }

  const photoSrc = (path: string | undefined) =>
    path ? (images.find((img) => img.path === path)?.dataUrl ?? path) : undefined;
  const soldOutCount = draft.products.filter((p) => p.soldOut).length;
  const usedCategoryIds = new Set(draft.products.map((p) => p.categoryId));

  const saveProduct = (
    product: ProductInput,
    previousId?: string,
    photo?: NewPhoto,
    newCategory?: NewCategory,
  ) => {
    setDraft((d) => {
      if (!d) return d;
      if (!newCategory) return upsertProduct(d, product, previousId);
      const created = addCategory(d, newCategory.name, newCategory.icon);
      return upsertProduct(created.menu, { ...product, categoryId: created.id }, previousId);
    });
    if (photo) setImages((list) => [...list.filter((i) => i.path !== photo.path), photo]);
    setEditing(null);
    setToast({
      text: `“${product.name}” guardado. Toca Publicar para verlo en el menú.`,
      tone: 'ok',
    });
  };

  const publish = async () => {
    setPublishing(true);
    try {
      // Solo se suben las fotos que el borrador sigue usando.
      const used = new Set(draft.products.map((p) => p.image));
      const { version: next } = await api.publish(
        draft,
        version,
        images.filter((i) => used.has(i.path)),
      );
      setPublished(draft);
      setVersion(next);
      setImages([]);
      localStorage.removeItem(DRAFT_KEY);
      setToast({ text: '¡Publicado! El menú se actualiza en 1–2 minutos.', tone: 'ok' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setToast({
          text: 'Tu sesión venció. Entra de nuevo: tus cambios siguen guardados.',
          tone: 'error',
        });
        onLogout();
        return;
      }
      const message =
        err instanceof ApiError ? [err.message, ...err.details].join(' ') : 'No se pudo publicar.';
      setToast({ text: message, tone: 'error' });
    } finally {
      setPublishing(false);
    }
  };

  const logout = async () => {
    await api.logout().catch(() => undefined);
    onLogout();
  };

  const chips: { id: string; label: string; count: number }[] = [
    { id: ALL, label: 'Todos', count: draft.products.length },
    ...draft.categories
      .filter((c) => usedCategoryIds.has(c.id))
      .map((c) => ({
        id: c.id,
        label: c.group && c.group !== c.name ? `${c.name}` : c.name,
        count: draft.products.filter((p) => p.categoryId === c.id).length,
      })),
    ...(soldOutCount > 0 ? [{ id: SOLD_OUT, label: 'Agotados', count: soldOutCount }] : []),
  ];

  return (
    <div class={`flex flex-col gap-6 ${changes > 0 ? 'pb-28' : 'pb-10'}`}>
      {/* Saludo */}
      <section class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div class="flex flex-col gap-1">
          <p class="text-sm font-semibold text-ink-muted">{greeting()}</p>
          <h1 class="font-display text-2xl leading-tight font-extrabold text-balance md:text-4xl">
            ¡Bienvenido de nuevo, {name}!
          </h1>
          <p class="text-sm text-ink-muted md:text-base">
            {draft.products.length} productos en el menú
            {soldOutCount > 0 &&
              ` · ${soldOutCount} ${soldOutCount === 1 ? 'agotado' : 'agotados'}`}
          </p>
        </div>
        <div class="flex gap-2">
          <a
            href="/"
            target="_blank"
            rel="noopener"
            class="flex h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-sm font-bold no-underline hover:border-ink"
          >
            <UiIcon name="external" size={18} /> Ver menú
          </a>
          <button
            type="button"
            onClick={logout}
            class="flex h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-bold text-ink-muted hover:bg-cream-deep hover:text-ink"
          >
            <UiIcon name="logout" size={18} /> Salir
          </button>
        </div>
      </section>

      {/* Herramientas */}
      <div class="flex flex-col gap-3">
        <div class="flex gap-2">
          <div class="relative flex-1">
            <label for="admin-search" class="sr-only">
              Buscar producto
            </label>
            <UiIcon
              name="search"
              class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              id="admin-search"
              type="search"
              placeholder="Buscar producto…"
              value={query}
              onInput={(e) => setQuery(e.currentTarget.value)}
              class="h-12 w-full rounded-xl border border-line bg-white pr-4 pl-12 text-base outline-none focus:border-ink"
            />
          </div>
          <button
            type="button"
            onClick={() => setEditing({})}
            class="flex h-12 shrink-0 items-center gap-1.5 rounded-xl bg-ink px-4 text-sm font-bold text-white transition-transform active:scale-[0.98] md:px-5"
          >
            <UiIcon name="plus" size={20} strokeWidth={2.5} />
            <span>
              Nuevo<span class="hidden sm:inline"> producto</span>
            </span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Filtrar productos"
          class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"
        >
          {chips.map((chip) => {
            const current = chip.id === filter;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={current}
                onClick={() => setFilter(chip.id)}
                class={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                  current ? 'bg-ink text-white' : 'border border-line bg-white hover:border-ink'
                } ${chip.id === SOLD_OUT && !current ? 'text-danger' : ''}`}
              >
                {chip.label}
                <span class="text-xs opacity-70">{chip.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lista: tarjetas en el teléfono, tabla en pantallas anchas */}
      <section
        aria-label="Productos"
        class="overflow-hidden rounded-2xl border border-line bg-white"
      >
        <div
          aria-hidden="true"
          class="hidden grid-cols-[4rem_minmax(0,2fr)_minmax(0,1fr)_7rem_7.5rem_3rem] items-center gap-4 border-b border-line bg-cream/60 px-4 py-2.5 text-xs font-bold tracking-wide text-ink-muted uppercase md:grid"
        >
          <span>Foto</span>
          <span>Producto</span>
          <span>Categoría</span>
          <span>Precio</span>
          <span>Disponible</span>
          <span />
        </div>

        {visible.length === 0 ? (
          <p class="px-4 py-12 text-center text-sm text-ink-muted">
            No hay productos con ese filtro.
          </p>
        ) : (
          <ul class="divide-y divide-line">
            {visible.map((p) => {
              const category = categoryById.get(p.categoryId);
              const price = p.variants ? `desde ${money(lowestPrice(p))}` : money(p.price ?? 0);
              const changed =
                JSON.stringify(published.products.find((x) => x.id === p.id)) !== JSON.stringify(p);
              const switchLabel = `${p.name} disponible`;
              return (
                <li
                  key={p.id}
                  class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5 md:grid-cols-[minmax(0,1fr)_7.5rem_3rem] md:gap-4 md:px-4"
                >
                  <button
                    type="button"
                    onClick={() => setEditing({ product: p })}
                    aria-label={`Editar ${p.name}`}
                    class="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-3 rounded-xl text-left md:grid-cols-[4rem_minmax(0,2fr)_minmax(0,1fr)_7rem] md:gap-4"
                  >
                    <span class={p.soldOut ? 'opacity-50 grayscale' : ''}>
                      <Thumb src={photoSrc(p.image)} icon={category?.icon ?? 'burger'} />
                    </span>
                    <span class="flex min-w-0 flex-col gap-0.5">
                      <span class="flex items-center gap-2">
                        <span class={`truncate font-bold ${p.soldOut ? 'text-ink-muted' : ''}`}>
                          {p.name}
                        </span>
                        {changed && (
                          <span class="shrink-0 rounded-md bg-brand px-1.5 py-0.5 text-[0.625rem] font-extrabold uppercase">
                            Sin publicar
                          </span>
                        )}
                      </span>
                      <span class="truncate text-xs text-ink-muted md:hidden">
                        {category?.name} · <strong class="text-ink">{price}</strong>
                        {p.soldOut && <span class="font-bold text-danger"> · Agotado</span>}
                      </span>
                      {p.description && (
                        <span class="hidden truncate text-xs text-ink-muted md:block">
                          {p.description}
                        </span>
                      )}
                    </span>
                    <span class="hidden truncate text-sm text-ink-muted md:block">
                      {category?.name}
                    </span>
                    <span class="hidden font-bold md:block">{price}</span>
                  </button>
                  <div class="flex items-center gap-1">
                    <Switch
                      checked={!p.soldOut}
                      label={switchLabel}
                      onChange={(on) => setDraft((d) => d && setSoldOut(d, p.id, !on))}
                    />
                    <span
                      class={`hidden text-xs font-bold md:inline ${p.soldOut ? 'text-danger' : 'text-success'}`}
                    >
                      {p.soldOut ? 'Agotado' : 'Sí'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditing({ product: p })}
                    aria-label={`Editar ${p.name}`}
                    class="hidden size-11 place-items-center rounded-xl text-ink-muted hover:bg-cream hover:text-ink md:grid"
                  >
                    <UiIcon name="edit" size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Barra de publicación */}
      {changes > 0 && (
        <div class="fixed inset-x-0 bottom-0 z-30 border-t border-ink bg-ink text-white shadow-lift">
          <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6">
            <p class="text-sm font-semibold">
              <span class="font-display text-lg font-extrabold text-brand">{changes}</span>{' '}
              {changes === 1 ? 'cambio sin publicar' : 'cambios sin publicar'}
            </p>
            <div class="ml-auto flex gap-2">
              <button
                type="button"
                disabled={publishing}
                onClick={() => {
                  setDraft(published);
                  setImages([]);
                }}
                class="h-11 rounded-xl px-4 text-sm font-bold text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                Descartar
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={publish}
                class="h-11 rounded-xl bg-brand px-6 text-sm font-extrabold text-ink transition-transform active:scale-[0.98] disabled:opacity-60"
              >
                {publishing ? 'Publicando…' : 'Publicar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Avisos */}
      <div
        aria-live="polite"
        class={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 ${changes > 0 ? 'bottom-24' : 'bottom-6'}`}
      >
        {toast && (
          <p
            role={toast.tone === 'error' ? 'alert' : 'status'}
            class={`pointer-events-auto max-w-lg rounded-2xl px-4 py-3 text-sm font-semibold shadow-lift ${
              toast.tone === 'error' ? 'bg-danger text-white' : 'bg-white text-ink'
            }`}
          >
            {toast.text}
          </p>
        )}
      </div>

      {editing && (
        <ProductEditor
          product={editing.product}
          defaultCategoryId={
            filter !== ALL && filter !== SOLD_OUT ? filter : (draft.categories[0]?.id ?? '')
          }
          categories={draft.categories}
          takenIds={draft.products.map((p) => p.id)}
          photoSrc={photoSrc}
          onSave={saveProduct}
          onDelete={(id) => {
            setDraft((d) => d && removeProduct(d, id));
            setEditing(null);
            setToast({ text: 'Producto eliminado del borrador.', tone: 'ok' });
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
