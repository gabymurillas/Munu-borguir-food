import { useStore } from '@nanostores/preact';
import { useHydratedStore } from '@/hooks/useHydratedStore';
import Price from '@/components/ui/Price';
import { $cartCount, $cartTotalCents } from '@/stores/cart';

/** Barra inferior fija (solo móvil/tablet) que lleva al pedido. */
export default function CartBar() {
  const count = useHydratedStore($cartCount, 0);
  const total = useStore($cartTotalCents);
  if (count === 0) return null;

  return (
    <div class="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <a
        href="/pedido/"
        class="mx-auto flex h-14 max-w-xl items-center justify-between rounded-2xl bg-ink px-4 text-white shadow-lift"
      >
        <span class="flex items-center gap-2.5 text-sm font-bold">
          <span class="rounded-lg bg-white/20 px-2 py-0.5 tabular-nums">{count}</span>
          Ver mi pedido
        </span>
        <Price cents={total} class="text-lg" />
      </a>
    </div>
  );
}
