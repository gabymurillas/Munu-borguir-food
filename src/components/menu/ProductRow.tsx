import Price from '@/components/ui/Price';
import { startingPriceCents } from '@/lib/menu/catalog';
import type { Product } from '@/lib/menu/types';
import AddButton from './AddButton';
import ProductImage from './ProductImage';

/** Fila horizontal, para combos y bebidas (listas largas con poca descripción). */
export default function ProductRow({ product }: { product: Product }) {
  return (
    <article class="flex items-center gap-3 rounded-2xl border border-line bg-white p-2.5">
      <ProductImage product={product} class="size-16 shrink-0 rounded-xl" iconSize={34} />
      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 class={`text-sm leading-snug font-bold ${product.soldOut ? 'text-ink-muted' : ''}`}>
          {product.name}
        </h3>
        {product.description && (
          <p class="line-clamp-2 text-xs text-ink-muted">{product.description}</p>
        )}
        <Price
          cents={startingPriceCents(product)}
          class="text-base"
          prefix={product.variants.length > 1 ? 'desde' : undefined}
        />
      </div>
      <AddButton productId={product.id} variant="outline" />
    </article>
  );
}
