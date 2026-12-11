import { useEffect, useRef, useState } from 'preact/hooks';
import FoodIcon from '@/components/icons/FoodIcon';
import UiIcon from '@/components/icons/UiIcon';
import {
  parsePrice,
  priceToInput,
  slugify,
  uniqueId,
  type CategoryIcon,
  type CategoryInput,
  type ProductInput,
} from '@/lib/admin/draft';
import { toProductPhoto } from './image';
import Switch from './Switch';

/** Categoría que se crea junto con el producto (al guardar). */
export interface NewCategory {
  name: string;
  icon: CategoryIcon;
}

const ICON_OPTIONS: { value: CategoryIcon; label: string }[] = [
  { value: 'burger', label: 'Burger' },
  { value: 'hotdog', label: 'Perro' },
  { value: 'fries', label: 'Papas' },
  { value: 'drink', label: 'Bebida' },
  { value: 'combo', label: 'Combo' },
];

interface VariantDraft {
  key: number;
  id?: string;
  label: string;
  price: string;
}

export interface NewPhoto {
  path: string;
  dataUrl: string;
}

interface Props {
  /** `undefined` = producto nuevo. */
  product?: ProductInput;
  defaultCategoryId: string;
  categories: CategoryInput[];
  takenIds: string[];
  photoSrc: (path: string | undefined) => string | undefined;
  /** Con `newCategory`, el producto va a esa categoría nueva (se crea al guardar). */
  onSave: (
    product: ProductInput,
    previousId: string | undefined,
    photo?: NewPhoto,
    newCategory?: NewCategory,
  ) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

type Errors = Partial<
  Record<'name' | 'category' | 'price' | 'variants' | 'badge' | 'photo', string>
>;

const NEW_CATEGORY_OPTION = '__nueva__';

let nextKey = 1;
const variantDraft = (label = '', price = ''): VariantDraft => ({ key: nextKey++, label, price });

const inputClass = (invalid?: boolean) =>
  `h-12 w-full rounded-xl border-2 bg-white px-3.5 text-base outline-none focus:border-ink ${
    invalid ? 'border-danger' : 'border-line'
  }`;

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: preact.ComponentChildren;
}) {
  return (
    <div class="flex flex-col gap-1.5">
      <label for={id} class="text-sm font-bold">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} class="text-sm font-semibold text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} class="text-xs text-ink-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export default function ProductEditor(props: Props) {
  const { product, categories, takenIds, photoSrc, onSave, onDelete, onClose } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(product?.name ?? '');
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? props.defaultCategoryId);
  const [newCategory, setNewCategory] = useState<NewCategory | null>(null);
  const [description, setDescription] = useState(product?.description ?? '');
  const [mode, setMode] = useState<'single' | 'variants'>(
    product?.variants ? 'variants' : 'single',
  );
  const [price, setPrice] = useState(priceToInput(product?.price));
  const [variants, setVariants] = useState<VariantDraft[]>(
    product?.variants
      ? product.variants.map((v) => ({ ...variantDraft(v.label, priceToInput(v.price)), id: v.id }))
      : [variantDraft(), variantDraft()],
  );
  const [available, setAvailable] = useState(!product?.soldOut);
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [badge, setBadge] = useState(product?.badge ?? '');
  const [image, setImage] = useState(product?.image);
  const [newPhoto, setNewPhoto] = useState<NewPhoto>();
  const [processing, setProcessing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, []);

  const preview = newPhoto?.dataUrl ?? photoSrc(image);
  const categoryIcon =
    newCategory?.icon ?? categories.find((c) => c.id === categoryId)?.icon ?? 'burger';

  const startNewCategory = () => {
    setNewCategory({ name: '', icon: categoryIcon });
    // Enfoca el nombre de la categoría cuando aparece el campo.
    requestAnimationFrame(() =>
      dialogRef.current?.querySelector<HTMLElement>('#p-new-category')?.focus(),
    );
  };

  const pickPhoto = async (event: Event) => {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    setProcessing(true);
    setErrors((e) => ({ ...e, photo: undefined }));
    try {
      const { dataUrl, ext } = await toProductPhoto(file);
      const base = product?.id ?? (uniqueId(name, takenIds) || 'producto');
      const path = `/images/productos/${base}-${Date.now().toString(36)}.${ext}`;
      setNewPhoto({ path, dataUrl });
      setImage(path);
    } catch (err) {
      setErrors((e) => ({ ...e, photo: err instanceof Error ? err.message : 'Foto inválida.' }));
    } finally {
      setProcessing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const save = (event: Event) => {
    event.preventDefault();
    const next: Errors = {};
    const trimmedName = name.trim();
    if (!trimmedName) next.name = 'Escribe el nombre del producto.';
    const categoryName = newCategory?.name.trim() ?? '';
    if (newCategory && categoryName.length < 2) {
      next.category = 'Escribe el nombre de la nueva categoría.';
    }

    let single: number | undefined;
    let parsedVariants: { id: string; label: string; price: number }[] | undefined;
    if (mode === 'single') {
      single = parsePrice(price);
      if (single === undefined) next.price = 'Escribe un precio válido, ej. 3,50.';
    } else {
      const usedIds: string[] = [];
      parsedVariants = [];
      for (const v of variants) {
        const value = parsePrice(v.price);
        if (!v.label.trim() || value === undefined) {
          next.variants = 'Cada tamaño necesita un nombre y un precio válido.';
          break;
        }
        const id = uniqueId(v.label, usedIds, 'opcion');
        usedIds.push(id);
        parsedVariants.push({ id, label: v.label.trim(), price: value });
      }
      if (variants.length < 2) next.variants = 'Agrega al menos 2 tamaños u opciones.';
    }
    if (badge.trim().length > 12) next.badge = 'Máximo 12 letras.';

    setErrors(next);
    if (Object.keys(next).length > 0) {
      const first = next.name
        ? 'p-name'
        : next.category
          ? 'p-new-category'
          : next.price
            ? 'p-price'
            : next.variants
              ? 'p-variant-0'
              : 'p-badge';
      dialogRef.current?.querySelector<HTMLElement>(`#${first}`)?.focus();
      return;
    }

    const id =
      product && product.name === trimmedName
        ? product.id
        : uniqueId(
            trimmedName,
            takenIds.filter((t) => t !== product?.id),
          );

    // La foto nueva toma el nombre final del producto (pudo subirse antes de escribirlo).
    const photo =
      newPhoto && image === newPhoto.path
        ? { ...newPhoto, path: newPhoto.path.replace(/[^/]+(?=-[a-z0-9]+\.(?:webp|jpg)$)/, id) }
        : undefined;
    const finalImage = photo?.path ?? image;

    const result: ProductInput = {
      id,
      categoryId,
      name: trimmedName,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(finalImage ? { image: finalImage } : {}),
      ...(mode === 'single' ? { price: single } : { variants: parsedVariants }),
      ...(featured ? { featured: true } : {}),
      ...(badge.trim() ? { badge: badge.trim() } : {}),
      ...(!available ? { soldOut: true } : {}),
    };
    onSave(
      result,
      product?.id,
      photo,
      newCategory ? { name: categoryName, icon: newCategory.icon } : undefined,
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="editor-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      class="m-0 h-dvh max-h-none w-full max-w-none bg-cream p-0 text-ink backdrop:bg-ink/60 backdrop:backdrop-blur-sm md:m-auto md:h-auto md:max-h-[90dvh] md:max-w-3xl md:rounded-3xl"
    >
      <form class="flex h-full max-h-[inherit] flex-col" onSubmit={save} noValidate>
        <header class="flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-3 md:px-6">
          <h2 id="editor-title" class="font-display text-lg font-extrabold md:text-xl">
            {product ? 'Editar producto' : 'Nuevo producto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar sin guardar"
            class="grid size-11 place-items-center rounded-xl hover:bg-cream"
          >
            <UiIcon name="close" />
          </button>
        </header>

        <div class="flex-1 overflow-y-auto px-4 py-5 md:px-6">
          <div class="grid gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
            {/* Foto */}
            <div class="flex flex-col gap-2">
              <span class="text-sm font-bold">Foto</span>
              <div class="relative aspect-[4/3] overflow-hidden rounded-2xl border-2 border-dashed border-line bg-cream-deep">
                {preview ? (
                  <img src={preview} alt="" class="size-full object-cover" />
                ) : (
                  <div class="grid size-full place-items-center text-ink/50">
                    <FoodIcon name={categoryIcon} size={64} strokeWidth={1.6} />
                  </div>
                )}
                {processing && (
                  <div class="absolute inset-0 grid place-items-center bg-white/70 text-sm font-bold">
                    Procesando…
                  </div>
                )}
              </div>
              <input
                ref={fileRef}
                id="p-photo"
                type="file"
                accept="image/*"
                class="sr-only"
                onChange={pickPhoto}
              />
              <div class="flex gap-2">
                <label
                  for="p-photo"
                  class="flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-ink bg-white text-sm font-bold hover:bg-cream"
                >
                  <UiIcon name="camera" size={18} />
                  {preview ? 'Cambiar foto' : 'Subir foto'}
                </label>
                {preview && (
                  <button
                    type="button"
                    onClick={() => {
                      setImage(undefined);
                      setNewPhoto(undefined);
                    }}
                    class="h-11 rounded-xl px-3 text-sm font-bold text-ink-muted hover:bg-cream-deep hover:text-ink"
                  >
                    Quitar
                  </button>
                )}
              </div>
              {errors.photo ? (
                <p class="text-sm font-semibold text-danger">{errors.photo}</p>
              ) : (
                <p class="text-xs text-ink-muted">Se recorta en 4:3 y se optimiza sola.</p>
              )}
            </div>

            {/* Datos */}
            <div class="flex flex-col gap-4">
              <Field id="p-name" label="Nombre" error={errors.name}>
                <input
                  id="p-name"
                  value={name}
                  maxLength={60}
                  autocomplete="off"
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? 'p-name-error' : undefined}
                  onInput={(e) => setName(e.currentTarget.value)}
                  class={inputClass(!!errors.name)}
                />
              </Field>

              {newCategory ? (
                <fieldset class="flex flex-col gap-3 rounded-2xl border-2 border-ink/15 bg-white p-3.5">
                  <legend class="sr-only">Nueva categoría</legend>
                  <div class="flex items-center justify-between gap-2">
                    <label for="p-new-category" class="text-sm font-bold">
                      Nueva categoría
                    </label>
                    <button
                      type="button"
                      onClick={() => setNewCategory(null)}
                      class="-my-2 min-h-11 px-1 text-sm font-bold text-ink-muted underline-offset-4 hover:text-ink hover:underline"
                    >
                      Usar una existente
                    </button>
                  </div>
                  <input
                    id="p-new-category"
                    value={newCategory.name}
                    maxLength={30}
                    autocomplete="off"
                    placeholder="Ej.: Postres, Arepas, Salchipapas"
                    aria-invalid={errors.category ? true : undefined}
                    aria-describedby={
                      errors.category ? 'p-new-category-error' : 'p-new-category-hint'
                    }
                    onInput={(e) => {
                      const value = e.currentTarget.value;
                      setNewCategory((c) => c && { ...c, name: value });
                    }}
                    class={inputClass(!!errors.category)}
                  />
                  {errors.category ? (
                    <p id="p-new-category-error" class="text-sm font-semibold text-danger">
                      {errors.category}
                    </p>
                  ) : categories.some(
                      (c) =>
                        newCategory.name.trim() && slugify(c.name) === slugify(newCategory.name),
                    ) ? (
                    <p id="p-new-category-hint" class="text-xs font-semibold text-ink">
                      Ya existe una categoría con ese nombre: el producto irá a esa.
                    </p>
                  ) : (
                    <p id="p-new-category-hint" class="text-xs text-ink-muted">
                      Aparecerá como un chip nuevo al final del menú.
                    </p>
                  )}
                  <div
                    role="radiogroup"
                    aria-label="Ícono de la categoría"
                    class="grid grid-cols-5 gap-1.5"
                  >
                    {ICON_OPTIONS.map((option) => {
                      const selected = newCategory.icon === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}

                          onClick={() => setNewCategory((c) => c && { ...c, icon: option.value })}
                          class={`flex h-16 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border-2 text-[11px] font-bold transition-colors ${
                            selected
                              ? 'border-ink bg-ink text-white'
                              : 'border-line bg-cream text-ink hover:border-ink'
                          }`}
                        >
                          <FoodIcon name={option.value} size={24} strokeWidth={1.8} />
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ) : (
                <div class="flex flex-col gap-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <label for="p-category" class="text-sm font-bold">
                      Categoría
                    </label>
                    <button
                      type="button"
                      onClick={startNewCategory}
                      class="-my-2 flex min-h-11 items-center gap-1 px-1 text-sm font-bold underline-offset-4 hover:underline"
                    >
                      <UiIcon name="plus" size={16} /> Nueva categoría
                    </button>
                  </div>
                  <select
                    id="p-category"
                    value={categoryId}
                    onChange={(e) => {
                      const value = e.currentTarget.value;
                      if (value === NEW_CATEGORY_OPTION) {
                        e.currentTarget.value = categoryId;
                        startNewCategory();
                      } else {
                        setCategoryId(value);
                      }
                    }}
                    class={inputClass()}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.group && c.group !== c.name ? `${c.group} · ${c.name}` : c.name}
                      </option>
                    ))}
                    <option value={NEW_CATEGORY_OPTION}>+ Nueva categoría…</option>
                  </select>
                </div>
              )}

              <Field
                id="p-description"
                label="Descripción (opcional)"
                hint="Qué trae. Ej.: carne, queso, tocineta."
              >
                <textarea
                  id="p-description"
                  rows={2}
                  maxLength={200}
                  value={description}
                  aria-describedby="p-description-hint"
                  onInput={(e) => setDescription(e.currentTarget.value)}
                  class="w-full rounded-xl border-2 border-line bg-white px-3.5 py-3 text-base outline-none focus:border-ink"
                />
              </Field>

              <fieldset class="flex flex-col gap-3">
                <legend class="mb-1.5 text-sm font-bold">Precio en dólares</legend>
                <div class="grid grid-cols-2 gap-1 rounded-xl bg-cream-deep p-1">
                  {(
                    [
                      ['single', 'Precio único'],
                      ['variants', 'Varios tamaños'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={mode === value}
                      onClick={() => setMode(value)}
                      class={`h-10 rounded-lg text-sm font-bold transition-colors ${
                        mode === value ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {mode === 'single' ? (
                  <div class="flex flex-col gap-1.5">
                    <label for="p-price" class="sr-only">
                      Precio
                    </label>
                    <div class="relative">
                      <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-bold text-ink-muted">
                        $
                      </span>
                      <input
                        id="p-price"
                        inputMode="decimal"
                        placeholder="0,00"
                        value={price}
                        aria-invalid={errors.price ? true : undefined}
                        aria-describedby={errors.price ? 'p-price-error' : undefined}
                        onInput={(e) => setPrice(e.currentTarget.value)}
                        onBlur={() => {
                          const value = parsePrice(price);
                          if (value !== undefined) setPrice(priceToInput(value));
                        }}
                        class={`${inputClass(!!errors.price)} pl-8 font-bold`}
                      />
                    </div>
                    {errors.price && (
                      <p id="p-price-error" class="text-sm font-semibold text-danger">
                        {errors.price}
                      </p>
                    )}
                  </div>
                ) : (
                  <div class="flex flex-col gap-2">
                    {variants.map((v, i) => (
                      <div key={v.key} class="grid grid-cols-[minmax(0,1fr)_7rem_2.75rem] gap-2">
                        <input
                          id={`p-variant-${i}`}
                          aria-label={`Nombre del tamaño ${i + 1}`}
                          placeholder={i === 0 ? 'Ej.: ½ ración' : 'Ej.: Ración'}
                          value={v.label}
                          maxLength={30}
                          onInput={(e) => {
                            const label = e.currentTarget.value;
                            setVariants((list) =>
                              list.map((x) => (x.key === v.key ? { ...x, label } : x)),
                            );
                          }}
                          class={inputClass(!!errors.variants && !v.label.trim())}
                        />
                        <div class="relative">
                          <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-bold text-ink-muted">
                            $
                          </span>
                          <input
                            aria-label={`Precio del tamaño ${i + 1}`}
                            inputMode="decimal"
                            placeholder="0,00"
                            value={v.price}
                            onInput={(e) => {
                              const value = e.currentTarget.value;
                              setVariants((list) =>
                                list.map((x) => (x.key === v.key ? { ...x, price: value } : x)),
                              );
                            }}
                            class={`${inputClass(!!errors.variants && parsePrice(v.price) === undefined)} pl-7 font-bold`}
                          />
                        </div>
                        <button
                          type="button"
                          disabled={variants.length <= 2}
                          onClick={() => setVariants((list) => list.filter((x) => x.key !== v.key))}
                          aria-label={`Quitar tamaño ${i + 1}`}
                          class="grid size-11 place-items-center self-center rounded-xl text-ink-muted hover:bg-cream-deep hover:text-danger disabled:opacity-30"
                        >
                          <UiIcon name="trash" size={18} />
                        </button>
                      </div>
                    ))}
                    {errors.variants && (
                      <p class="text-sm font-semibold text-danger">{errors.variants}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => setVariants((list) => [...list, variantDraft()])}
                      class="flex h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line text-sm font-bold text-ink-muted hover:border-ink hover:text-ink"
                    >
                      <UiIcon name="plus" size={18} /> Agregar tamaño
                    </button>
                  </div>
                )}
              </fieldset>

              <div class="flex flex-col divide-y divide-line rounded-2xl border border-line bg-white">
                <div class="flex items-center justify-between gap-4 px-4 py-3">
                  <div>
                    <p id="p-available-label" class="text-sm font-bold">
                      Disponible
                    </p>
                    <p class="text-xs text-ink-muted">Apágalo si se acabó: se verá “Agotado”.</p>
                  </div>
                  <Switch
                    checked={available}
                    onChange={setAvailable}
                    labelledBy="p-available-label"
                  />
                </div>
                <div class="flex items-center justify-between gap-4 px-4 py-3">
                  <div>
                    <p id="p-featured-label" class="text-sm font-bold">
                      En “Los más pedidos”
                    </p>
                    <p class="text-xs text-ink-muted">Sale primero, en el chip Populares.</p>
                  </div>
                  <Switch checked={featured} onChange={setFeatured} labelledBy="p-featured-label" />
                </div>
              </div>

              <Field
                id="p-badge"
                label="Etiqueta (opcional)"
                hint="Palabra corta sobre la foto. Ej.: Nuevo, Top."
                error={errors.badge}
              >
                <input
                  id="p-badge"
                  value={badge}
                  maxLength={12}
                  aria-describedby={errors.badge ? 'p-badge-error' : 'p-badge-hint'}
                  onInput={(e) => setBadge(e.currentTarget.value)}
                  class={inputClass(!!errors.badge)}
                />
              </Field>
            </div>
          </div>
        </div>

        <footer class="flex flex-wrap items-center gap-2 border-t border-line bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-6">
          {product &&
            (confirmDelete ? (
              <div class="flex items-center gap-2" role="group" aria-label="Confirmar eliminación">
                <button
                  type="button"
                  onClick={() => onDelete(product.id)}
                  class="h-11 rounded-xl bg-danger px-4 text-sm font-bold text-white"
                >
                  Sí, eliminar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  class="h-11 rounded-xl px-3 text-sm font-bold text-ink-muted hover:bg-cream"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                class="flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-danger hover:bg-danger/10"
              >
                <UiIcon name="trash" size={18} /> Eliminar
              </button>
            ))}
          <div class="ml-auto flex gap-2">
            <button
              type="button"
              onClick={onClose}
              class="hidden h-11 rounded-xl px-4 text-sm font-bold text-ink-muted hover:bg-cream sm:block"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={processing}
              class="h-11 rounded-xl bg-ink px-6 text-sm font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              Guardar
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
