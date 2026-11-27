import UiIcon from '@/components/icons/UiIcon';
import { getProduct, needsOptions } from '@/lib/menu/catalog';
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
export default function AddButton({ productId, variant = 'solid', label = 'Agregar' }: Props) {
  const product = getProduct(productId);
  if (!product) return null;

  const handleClick = () => {
    const firstVariant = product.variants[0];
    if (needsOptions(product) || !firstVariant) openProduct(product.id);
    else addToCart({ productId: product.id, variantId: firstVariant.id });
  };

  const name = product.name;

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
        <UiIcon name="plus" size={20} strokeWidth={2.5} />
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
      {label}
    </button>
  );
}
