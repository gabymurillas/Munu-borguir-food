import { useEffect, useRef, useState } from 'preact/hooks';
import UiIcon from '@/components/icons/UiIcon';
import { getProduct, isOrderable, needsOptions } from '@/lib/menu/catalog';
import { addToCart } from '@/stores/cart';
import { openProduct } from '@/stores/ui';

interface Props {
  productId: string;
  variant?: 'solid' | 'outline' | 'icon' | 'brand';
  label?: string;
}

/**
 * Agrega directo al pedido si no hay nada que elegir; si el producto tiene variantes o
 * toppings, abre la hoja de detalle.
 */
const FEEDBACK_MS = 1200;

export default function AddButton({ productId, variant = 'solid', label = 'Agregar' }: Props) {
  const [added, setAdded] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const product = getProduct(productId);
  if (!product) return null;

  const handleClick = () => {
    const firstVariant = product.variants[0];
    if (needsOptions(product) || !firstVariant) {
      openProduct(product.id);
      return;
    }
    addToCart({ productId: product.id, variantId: firstVariant.id });
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), FEEDBACK_MS);
  };

  const name = product.name;

  if (!isOrderable(product)) {
    return (
      <span class="grid h-11 shrink-0 place-items-center rounded-xl bg-cream-deep px-3 text-xs font-bold text-ink-muted">
        Agotado
      </span>
    );
  }

  if (variant === 'icon' || variant === 'outline') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Agregar ${name}`}
        class={`grid size-11 shrink-0 place-items-center rounded-xl transition-transform active:scale-95 ${
          variant === 'icon' ? 'bg-ink text-white' : 'border-2 border-ink bg-white text-ink'
        }`}
      >
        <UiIcon name={added ? 'check' : 'plus'} size={20} strokeWidth={2.5} />
        <span class="sr-only" aria-live="polite">
          {added ? `${name} agregado` : ''}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`${label}: ${name}`}
      class={`h-11 shrink-0 rounded-xl px-4 text-sm font-bold transition-transform active:scale-95 ${
        variant === 'brand' ? 'bg-brand text-ink' : 'bg-ink text-white'
      }`}
    >
      {added ? '¡Agregado!' : label}
      <span class="sr-only" aria-live="polite">
        {added ? `${name} agregado` : ''}
      </span>
    </button>
  );
}
