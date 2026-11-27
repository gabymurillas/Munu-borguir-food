import { useStore } from '@nanostores/preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import UiIcon from '@/components/icons/UiIcon';
import Price from '@/components/ui/Price';
import QuantityStepper from '@/components/ui/QuantityStepper';
import { MAX_NOTE_LENGTH } from '@/lib/cart';
import { getProduct, toppingsFor } from '@/lib/menu/catalog';
import { formatUsd } from '@/lib/money';
import { addToCart } from '@/stores/cart';
import { $openProductId, closeProduct } from '@/stores/ui';
import ProductImage from './ProductImage';

/**
 * Hoja de detalle: variante, toppings, nota y cantidad. Usa <dialog> nativo, que ya trae
 * foco atrapado, cierre con Esc y fondo inerte. Se monta una sola vez por página.
 */
export default function ProductSheet() {
  const productId = useStore($openProductId);
  const product = productId ? getProduct(productId) : undefined;
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [variantId, setVariantId] = useState('');
  const [toppingIds, setToppingIds] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  // Reinicia el formulario y abre/cierra el diálogo cuando cambia el producto.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (product) {
      setVariantId(product.variants[0]?.id ?? '');
      setToppingIds([]);
      setNote('');
      setQuantity(1);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [product]);

  // iOS Safari permite hacer scroll a la página detrás de un <dialog> modal: se bloquea a mano.
  useEffect(() => {
    if (!product) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [product]);

  const toppings = useMemo(() => (product ? toppingsFor(product) : []), [product]);

  const unitCents = useMemo(() => {
    if (!product) return 0;
    const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
    const extras = toppings
      .filter((t) => toppingIds.includes(t.id))
      .reduce((sum, t) => sum + t.priceCents, 0);
    return (variant?.priceCents ?? 0) + extras;
  }, [product, variantId, toppingIds, toppings]);

  const toggleTopping = (id: string) =>
    setToppingIds((current) =>
      current.includes(id) ? current.filter((t) => t !== id) : [...current, id],
    );

  const handleSubmit = (event: Event) => {
    event.preventDefault();
    if (!product) return;
    addToCart({ productId: product.id, variantId, toppingIds, note, quantity });
    closeProduct();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="sheet-title"
      onClose={closeProduct}
      onClick={(e) => e.target === dialogRef.current && closeProduct()}
      class="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-cream p-0 text-ink backdrop:bg-ink/55 md:m-auto md:max-w-lg md:rounded-3xl"
    >
      {product && (
        <form onSubmit={handleSubmit} class="flex max-h-[92dvh] flex-col">
          <div class="overflow-y-auto">
            <div class="relative">
              <ProductImage product={product} class="h-52 w-full md:h-60" iconSize={96} />
              <button
                type="button"
                onClick={closeProduct}
                aria-label="Cerrar"
                class="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-white text-ink shadow-sm"
              >
                <UiIcon name="close" />
              </button>
            </div>

            <div class="flex flex-col gap-5 p-4 md:p-6">
              <div class="flex items-start justify-between gap-4">
                <h2 id="sheet-title" class="font-display text-2xl leading-tight font-extrabold">
                  {product.name}
                </h2>
                <Price cents={unitCents} class="text-2xl" withSecondary />
              </div>
              {product.description && (
                <p class="-mt-2 text-sm leading-relaxed text-ink-muted">{product.description}</p>
              )}

              {product.variants.length > 1 && (
                <fieldset class="flex flex-col gap-2">
                  <legend class="mb-2 font-display font-extrabold">Elige una opción</legend>
                  {product.variants.map((variant) => (
                    <label
                      key={variant.id}
                      class={`flex min-h-12 cursor-pointer items-center justify-between rounded-xl border-[1.5px] bg-white px-3 text-sm font-semibold ${
                        variant.id === variantId ? 'border-ink' : 'border-line'
                      }`}
                    >
                      <span class="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="variant"
                          value={variant.id}
                          checked={variant.id === variantId}
                          onChange={() => setVariantId(variant.id)}
                          class="size-5 accent-ink"
                        />
                        {variant.label}
                      </span>
                      <span class="tabular-nums">{formatUsd(variant.priceCents)}</span>
                    </label>
                  ))}
                </fieldset>
              )}

              {toppings.length > 0 && (
                <fieldset class="flex flex-col gap-2">
                  <legend class="mb-2 font-display font-extrabold">
                    Agrega toppings{' '}
                    <span class="font-sans text-xs font-medium text-ink-muted">· opcional</span>
                  </legend>
                  {toppings.map((topping) => {
                    const checked = toppingIds.includes(topping.id);
                    return (
                      <label
                        key={topping.id}
                        class={`flex min-h-12 cursor-pointer items-center justify-between rounded-xl border-[1.5px] bg-white px-3 text-sm font-semibold ${
                          checked ? 'border-ink' : 'border-line'
                        }`}
                      >
                        <span class="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTopping(topping.id)}
                            class="size-5 accent-ink"
                          />
                          {topping.name}
                        </span>
                        <span class="text-ink-muted tabular-nums">
                          + {formatUsd(topping.priceCents)}
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
              )}

              <label class="flex flex-col gap-1.5 text-sm font-bold">
                Nota para la cocina
                <textarea
                  rows={2}
                  maxLength={MAX_NOTE_LENGTH}
                  value={note}
                  onInput={(e) => setNote(e.currentTarget.value)}
                  placeholder="Ej: sin cebolla, salsa aparte"
                  class="resize-none rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-base font-normal text-ink placeholder:text-ink-muted"
                />
              </label>
            </div>
          </div>

          <div class="flex items-center gap-3 border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <QuantityStepper
              value={quantity}
              onChange={setQuantity}
              itemName={product.name}
              size="lg"
            />
            <button
              type="submit"
              class="flex h-13 flex-1 items-center justify-between rounded-xl bg-ink px-4 font-bold text-white"
            >
              <span>Agregar</span>
              <Price cents={unitCents * quantity} class="text-lg" />
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
