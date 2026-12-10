import Price from '@/components/ui/Price';
import { startingPriceCents } from '@/lib/menu/catalog';
import type { Product } from '@/lib/menu/types';
import AddButton from './AddButton';
import ProductImage from './ProductImage';

interface Props {
  product: Product;
}

/** Tarjeta vertical con foto, para productos principales. */
export default function ProductCard({ product }: Props) {
  const fromPrice = product.variants.length > 1;

  return (
    <article class="flex h-full flex-col gap-2 rounded-2xl border border-line bg-white p-2.5">
      <div class="relative">
        <ProductImage product={product} class="h-32 w-full rounded-xl md:h-40" />
        {product.soldOut ? (
          <span class="absolute top-2 left-2 rounded-md bg-white px-1.5 py-0.5 text-[0.625rem] font-extrabold tracking-wide text-ink uppercase">
            Agotado
          </span>
        ) : (
          product.badge && (
            <span class="absolute top-2 left-2 rounded-md bg-ink px-1.5 py-0.5 text-[0.625rem] font-extrabold tracking-wide text-white uppercase">
              {product.badge}
            </span>
          )
        )}
      </div>
      <h3
        class={`text-sm leading-snug font-bold md:text-[0.9375rem] ${product.soldOut ? 'text-ink-muted' : ''}`}
      >
        {product.name}
      </h3>
      {product.description && (
        <p class="line-clamp-3 text-xs leading-relaxed text-ink-muted md:text-[0.8125rem]">
          {product.description}
        </p>
      )}
      <div class="mt-auto flex items-end justify-between gap-2 pt-1">
        <Price
          cents={startingPriceCents(product)}
          class="text-lg"
          prefix={fromPrice ? 'desde' : undefined}
          withSecondary
        />
        <AddButton productId={product.id} variant="solid" />
      </div>
    </article>
  );
}
