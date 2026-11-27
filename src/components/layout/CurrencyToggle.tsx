import { useStore } from '@nanostores/preact';
import { useHydratedStore } from '@/hooks/useHydratedStore';
import { $currency } from '@/stores/currency';
import { $exchangeRate } from '@/stores/exchange-rate';
import type { Currency } from '@/lib/money';

const OPTIONS: { value: Currency; label: string }[] = [
  { value: 'USD', label: 'USD' },
  { value: 'VES', label: 'Bs' },
];

/** Selector de moneda. Bs se deshabilita si no hay tasa disponible. */
export default function CurrencyToggle() {
  const currency = useHydratedStore($currency, 'USD');
  const rate = useStore($exchangeRate);
  const vesDisabled = rate.status !== 'ready';
  const active = vesDisabled ? 'USD' : currency;

  return (
    <div role="group" aria-label="Moneda de los precios" class="flex rounded-full bg-ink/12 p-1">
      {OPTIONS.map((option) => {
        const disabled = option.value === 'VES' && vesDisabled;
        const pressed = active === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={pressed}
            disabled={disabled}
            title={disabled ? 'Tasa BCV no disponible' : undefined}
            onClick={() => $currency.set(option.value)}
            class={`h-9 min-w-11 rounded-full px-3 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              pressed ? 'bg-ink text-white' : 'text-ink hover:bg-ink/10'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
