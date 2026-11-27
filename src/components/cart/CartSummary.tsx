import { useStore } from '@nanostores/preact';
import { useHydrated } from '@/hooks/useHydratedStore';
import Price from '@/components/ui/Price';
import FoodIcon from '@/components/icons/FoodIcon';
import { formatUsd } from '@/lib/money';
import { $cartTotalCents, $pricedLines } from '@/stores/cart';

/** Resumen lateral del pedido en escritorio. */
export default function CartSummary() {
  const lines = useStore($pricedLines);
  const total = useStore($cartTotalCents);
  const hydrated = useHydrated();

  return (
    <section
      aria-labelledby="resumen-pedido"
      class="flex flex-col gap-3 rounded-3xl border border-line bg-white p-5"
    >
      <h2 id="resumen-pedido" class="font-display text-xl font-extrabold">
        Tu pedido
      </h2>

      {!hydrated ? (
        <div class="h-24 animate-pulse rounded-2xl bg-cream-deep" aria-hidden="true" />
      ) : lines.length === 0 ? (
        <div class="flex flex-col items-center gap-2 py-6 text-center text-sm text-ink-muted">
          <FoodIcon name="burger" size={44} strokeWidth={1.6} />
          Aún no agregas nada. ¡Elige tu Borguir!
        </div>
      ) : (
        <>
          <ul class="flex flex-col">
            {lines.map((line) => (
              <li
                key={line.key}
                class="flex justify-between gap-3 border-b border-cream-deep py-2.5 text-sm"
              >
                <span>
                  <strong class="tabular-nums">{line.quantity}×</strong> {line.product.name}
                  {line.variantLabel && ` (${line.variantLabel})`}
                  {line.toppings.length > 0 && (
                    <span class="block text-xs text-ink-muted">
                      + {line.toppings.map((t) => t.name).join(', ')}
                    </span>
                  )}
                </span>
                <span class="font-bold tabular-nums">{formatUsd(line.totalCents)}</span>
              </li>
            ))}
          </ul>
          <div class="flex items-baseline justify-between">
            <span class="font-display text-lg font-extrabold">Total</span>
            <Price cents={total} class="text-2xl" withSecondary />
          </div>
          <a
            href="/pedido/"
            class="grid h-13 place-items-center rounded-xl bg-success font-bold text-white hover:brightness-110"
          >
            Continuar al pedido
          </a>
        </>
      )}
    </section>
  );
}
