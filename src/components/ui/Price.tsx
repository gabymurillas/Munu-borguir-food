import { useStore } from '@nanostores/preact';
import { useHydratedStore } from '@/hooks/useHydratedStore';
import { $currency } from '@/stores/currency';
import { $exchangeRate, rateValue } from '@/stores/exchange-rate';
import { formatMoney, formatUsd, formatVes, usdCentsToVes } from '@/lib/money';

interface Props {
  cents: number;
  class?: string;
  /** Muestra debajo el monto en la otra moneda. */
  withSecondary?: boolean;
  prefix?: string;
}

/** Precio reactivo a la moneda elegida y a la tasa BCV. */
export default function Price({ cents, class: className, withSecondary = false, prefix }: Props) {
  const currency = useHydratedStore($currency, 'USD');
  const rate = rateValue(useStore($exchangeRate));
  const showingVes = currency === 'VES' && rate !== null;

  const secondary = showingVes
    ? formatUsd(cents)
    : rate !== null
      ? formatVes(usdCentsToVes(cents, rate))
      : null;

  return (
    <span class="inline-flex flex-col leading-tight">
      <span class={`font-display font-extrabold whitespace-nowrap tabular-nums ${className ?? ''}`}>
        {prefix && <span class="mr-1 text-[0.8em] font-semibold">{prefix}</span>}
        {formatMoney(cents, currency, rate)}
      </span>
      {withSecondary && secondary && (
        <span class="text-xs font-medium whitespace-nowrap text-ink-muted tabular-nums">
          {secondary}
        </span>
      )}
    </span>
  );
}
