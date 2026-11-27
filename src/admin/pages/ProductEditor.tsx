import { useMemo, useRef, useState } from 'preact/hooks';
import {
  deleteProduct,
  saveProduct,
  uploadProductImage,
  type AdminProduct,
  type Catalog,
} from '../api';
import PriceField from '../components/PriceField';
import Switch from '../components/Switch';
import { parsePrice, priceToInput, slugify, uniqueSlug } from '../format';
import { navigate } from '../router';
import { saveAndPublish, showToast } from '../state';

interface Props {
  catalog: Catalog;
  /** null = producto nuevo. */
  productId: string | null;
  onSaved: () => Promise<void>;
}

interface VariantDraft {
  key: number;
  id: string;
  label: string;
  price: string;
}

const field =
  'rounded-xl border-[1.5px] border-line bg-white px-3 text-base font-normal text-ink placeholder:text-ink-muted aria-[invalid=true]:border-danger';

let variantKey = 0;
const toVariantDrafts = (product: AdminProduct | undefined): VariantDraft[] =>
  (product?.product_variants ?? []).map((v) => ({
    key: ++variantKey,
    id: v.id,
    label: v.label,
    price: priceToInput(v.price),
  }));

export default function ProductEditor({ catalog, productId, onSaved }: Props) {
  const product = productId ? catalog.products.find((p) => p.id === productId) : undefined;
  const isNew = productId === null;

  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [categoryId, setCategoryId] = useState(
    product?.category_id ?? catalog.categories[0]?.id ?? '',
  );
  const [multi, setMulti] = useState((product?.product_variants.length ?? 0) >= 2);
  const [price, setPrice] = useState(priceToInput(product?.price));
  const [variants, setVariants] = useState<VariantDraft[]>(() => {
    const existing = toVariantDrafts(product);
    return existing.length >= 2
      ? existing
      : [
          { key: ++variantKey, id: '', label: '', price: '' },
          { key: ++variantKey, id: '', label: '', price: '' },
        ];
  });
  const [available, setAvailable] = useState(product?.available ?? true);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [badge, setBadge] = useState(product?.badge ?? '');
  const [imageUrl, setImageUrl] = useState(product?.image_url ?? null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // El id se fija al crear el producto: el carrito de los clientes lo guarda.
  const id = useMemo(
    () =>
      product?.id ??
      uniqueSlug(
        name || 'producto',
        catalog.products.map((p) => p.id),
      ),
    [product, name, catalog.products],
  );

  if (!isNew && !product) {
    return (
      <div class="flex flex-col items-start gap-3 py-10">
        <h1 class="font-display text-2xl font-extrabold">Producto no encontrado</h1>
        <a href="#/productos" class="font-bold">
          ← Volver a productos
        </a>
      </div>
    );
  }

  const errors = {
    name: name.trim() ? '' : 'Escribe el nombre.',
    price: !multi && parsePrice(price) === null ? 'Escribe un precio como 3.50' : '',
    variants:
      multi && variants.some((v) => !v.label.trim() || parsePrice(v.price) === null)
        ? 'Cada opción necesita nombre y precio.'
        : multi && new Set(variants.map((v) => slugify(v.label))).size !== variants.length
          ? 'Las opciones no pueden repetirse.'
          : '',
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const updateVariant = (key: number, change: Partial<VariantDraft>) =>
    setVariants((list) => list.map((v) => (v.key === key ? { ...v, ...change } : v)));

  const handleImage = async (event: Event) => {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      setImageUrl(await uploadProductImage(id, file));
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'No se pudo subir la foto.');
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const handleSubmit = async (event: Event) => {
    event.preventDefault();
    if (hasErrors) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    const ok = await saveAndPublish(() =>
      saveProduct({
        id,
        category_id: categoryId,
        name: name.trim(),
        description: description.trim(),
        image_url: imageUrl,
        price: multi ? null : parsePrice(price),
        featured,
        badge: badge.trim(),
        available,
        variants: multi
          ? variants.map((v) => ({
              id: v.id || slugify(v.label),
              label: v.label.trim(),
              price: parsePrice(v.price) ?? 0,
            }))
          : [],
      }),
    );
    setSaving(false);
    if (ok) {
      await onSaved();
      navigate('/productos');
    }
  };

  const handleDelete = async () => {
    if (!product) return;
    setSaving(true);
    const ok = await saveAndPublish(() => deleteProduct(product));
    setSaving(false);
    if (ok) {
      await onSaved();
      navigate('/productos');
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate class="mx-auto flex max-w-xl flex-col gap-5">
      <div class="flex items-center gap-1">
        <a
          href="#/productos"
          aria-label="Volver a productos"
          class="-ml-2 grid size-11 place-items-center rounded-full hover:bg-cream-deep"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </a>
        <h1 class="font-display text-2xl font-extrabold">
          {isNew ? 'Nuevo producto' : 'Editar producto'}
        </h1>
      </div>

      <div class="flex items-center gap-3.5">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={`Foto de ${name || 'producto'}`}
            class="size-26 shrink-0 rounded-2xl object-cover"
          />
        ) : (
          <span class="grid size-26 shrink-0 place-items-center rounded-2xl bg-cream-deep text-[0.6875rem] font-bold text-ink-muted">
            SIN FOTO
          </span>
        )}
        <div class="flex flex-col items-start gap-2">
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            class="sr-only"
            id="foto"
            onChange={handleImage}
          />
          <label
            for="foto"
            class={`flex h-11 cursor-pointer items-center gap-2 rounded-xl border-[1.5px] border-ink bg-white px-3.5 text-sm font-bold ${uploading ? 'pointer-events-none opacity-60' : ''}`}
          >
            {uploading ? 'Subiendo…' : imageUrl ? 'Cambiar foto' : 'Subir foto'}
          </label>
          {imageUrl && (
            <button
              type="button"
              onClick={() => setImageUrl(null)}
              class="py-1 text-xs font-semibold text-ink-muted"
            >
              Quitar foto
            </button>
          )}
          <span class="text-xs text-ink-muted">JPG o PNG. Se optimiza automáticamente.</span>
        </div>
      </div>

      <label class="flex flex-col gap-1.5 text-sm font-bold">
        Nombre
        <input
          type="text"
          maxLength={80}
          value={name}
          onInput={(e) => setName(e.currentTarget.value)}
          aria-invalid={showErrors && Boolean(errors.name)}
          class={`${field} h-12`}
        />
        {showErrors && errors.name && (
          <span class="text-xs font-semibold text-danger">{errors.name}</span>
        )}
      </label>

      <label class="flex flex-col gap-1.5 text-sm font-bold">
        <span>
          Descripción <span class="font-medium text-ink-muted">· ingredientes, tamaño…</span>
        </span>
        <textarea
          rows={3}
          maxLength={300}
          value={description}
          onInput={(e) => setDescription(e.currentTarget.value)}
          class={`${field} resize-none py-2.5`}
        />
      </label>

      <label class="flex flex-col gap-1.5 text-sm font-bold">
        Categoría
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.currentTarget.value)}
          class={`${field} h-12`}
        >
          {catalog.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>

      <fieldset class="flex flex-col gap-2.5">
        <legend class="mb-2.5 font-display text-base font-extrabold">Precio</legend>
        <div class="grid grid-cols-2 gap-1 rounded-2xl bg-cream-deep p-1">
          {[false, true].map((option) => (
            <label
              key={String(option)}
              class={`grid h-10.5 cursor-pointer place-items-center rounded-xl text-[0.8125rem] font-bold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink ${multi === option ? 'bg-ink text-white' : ''}`}
            >
              <input
                type="radio"
                name="modo-precio"
                class="sr-only"
                checked={multi === option}
                onChange={() => setMulti(option)}
              />
              {option ? 'Varias opciones' : 'Un precio'}
            </label>
          ))}
        </div>
        {multi ? (
          <div class="flex flex-col gap-2">
            {variants.map((v, index) => (
              <div key={v.key} class="flex items-end gap-2">
                <label class="flex min-w-0 flex-1 flex-col gap-1.5 text-xs font-bold">
                  Opción {index + 1}
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="Ej: ½ ración"
                    value={v.label}
                    onInput={(e) => updateVariant(v.key, { label: e.currentTarget.value })}
                    class={`${field} h-11 w-full`}
                  />
                </label>
                <PriceField
                  label={`Precio de la opción ${index + 1}`}
                  value={v.price}
                  onInput={(value) => updateVariant(v.key, { price: value })}
                />
                <button
                  type="button"
                  aria-label={`Quitar opción ${index + 1}`}
                  disabled={variants.length <= 2}
                  onClick={() => setVariants((list) => list.filter((x) => x.key !== v.key))}
                  class="grid size-11 shrink-0 place-items-center text-danger disabled:opacity-30"
                >
                  ✕
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setVariants((list) => [
                  ...list,
                  { key: ++variantKey, id: '', label: '', price: '' },
                ])
              }
              class="self-start py-2 text-sm font-bold"
            >
              + Agregar opción
            </button>
            {showErrors && errors.variants && (
              <span class="text-xs font-semibold text-danger">{errors.variants}</span>
            )}
          </div>
        ) : (
          <>
            <PriceField
              label="Precio en USD"
              showLabel
              size="lg"
              value={price}
              onInput={setPrice}
            />
            {showErrors && errors.price && !price && (
              <span class="text-xs font-semibold text-danger">{errors.price}</span>
            )}
          </>
        )}
      </fieldset>

      <div class="flex flex-col rounded-2xl border-[1.5px] border-line bg-white">
        <div class="flex items-center gap-3 border-b border-cream-deep py-2 pr-1 pl-3.5">
          <span class="flex flex-1 flex-col">
            <span class="text-sm font-bold">Disponible</span>
            <span class="text-xs text-ink-muted">Si lo apagas, aparece como "Agotado"</span>
          </span>
          <Switch label="Disponible" checked={available} onChange={setAvailable} />
        </div>
        <div class="flex items-center gap-3 py-2 pr-1 pl-3.5">
          <span class="flex flex-1 flex-col">
            <span class="text-sm font-bold">Destacar</span>
            <span class="text-xs text-ink-muted">Se muestra en "Los más pedidos"</span>
          </span>
          <Switch label="Destacar" checked={featured} onChange={setFeatured} />
        </div>
      </div>

      <label class="flex flex-col gap-1.5 text-sm font-bold">
        <span>
          Etiqueta{' '}
          <span class="font-medium text-ink-muted">
            · opcional, máx. 12 letras (ej. Top, Nuevo)
          </span>
        </span>
        <input
          type="text"
          maxLength={12}
          placeholder="Sin etiqueta"
          value={badge}
          onInput={(e) => setBadge(e.currentTarget.value)}
          class={`${field} h-12`}
        />
      </label>

      <button
        type="submit"
        disabled={saving || uploading}
        class="h-13.5 rounded-xl bg-success font-bold text-white disabled:opacity-60"
      >
        {saving ? 'Guardando…' : 'Guardar y publicar'}
      </button>
      <p class="-mt-3 text-center text-xs text-ink-muted">
        El menú público se actualiza en 1–2 minutos.
      </p>

      {!isNew && (
        <div class="mt-2 flex flex-col gap-2 border-t border-line pt-5">
          {confirmDelete ? (
            <div
              class="flex flex-col gap-2 rounded-2xl border-[1.5px] border-danger p-3"
              role="alertdialog"
              aria-label="Confirmar eliminación"
            >
              <p class="text-sm font-semibold">
                ¿Eliminar "{product?.name}" del menú? No se puede deshacer.
              </p>
              <div class="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  class="h-11 flex-1 rounded-xl border-[1.5px] border-line font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={saving}
                  class="h-11 flex-1 rounded-xl bg-danger font-bold text-white disabled:opacity-60"
                >
                  Sí, eliminar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              class="h-12 rounded-xl border-[1.5px] border-danger font-bold text-danger"
            >
              Eliminar producto
            </button>
          )}
          <span class="text-center text-xs text-ink-muted">
            Para dejar de venderlo por un tiempo, mejor apaga "Disponible".
          </span>
        </div>
      )}
    </form>
  );
}
