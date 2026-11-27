import { useHydratedStore } from '@/hooks/useHydratedStore';
import UiIcon from '@/components/icons/UiIcon';
import { $cartCount } from '@/stores/cart';

export default function CartButton() {
  const count = useHydratedStore($cartCount, 0);
  const label = count === 1 ? '1 producto' : `${count} productos`;

  return (
    <a
      href="/pedido/"
      aria-label={`Ver mi pedido, ${label}`}
      class="relative grid size-11 place-items-center rounded-full bg-white text-ink shadow-sm transition-transform hover:scale-105"
    >
      <UiIcon name="cart" size={22} />
      {count > 0 && (
        <span class="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[0.6875rem] font-bold text-white tabular-nums">
          {count}
        </span>
      )}
    </a>
  );
}
