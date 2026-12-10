import FoodIcon from '@/components/icons/FoodIcon';
import { getCategory } from '@/lib/menu/catalog';
import type { Product } from '@/lib/menu/types';

interface Props {
  product: Product;
  class?: string;
  iconSize?: number;
}

/** Foto del producto o, mientras no haya foto, un placeholder con el ícono de su categoría. */
export default function ProductImage({ product, class: className = '', iconSize = 56 }: Props) {
  const muted = product.soldOut ? 'grayscale opacity-60' : '';
  if (product.image) {
    return (
      <img
        src={product.image}
        alt={product.name}
        loading="lazy"
        decoding="async"
        class={`object-cover ${muted} ${className}`}
      />
    );
  }

  const icon = getCategory(product.categoryId)?.icon ?? 'burger';
  return (
    <div
      class={`food-pattern grid place-items-center bg-cream-deep text-ink/70 ${muted} ${className}`}
      style="--pattern-opacity: 0.07; --pattern-size: 140px"
      aria-hidden="true"
    >
      <FoodIcon name={icon} size={iconSize} strokeWidth={1.8} />
    </div>
  );
}
