import { useStore } from '@nanostores/preact';
import { $exchangeRate } from '@/stores/exchange-rate';
import { formatVes } from '@/lib/money';

export default function RateLabel() {
  const state = useStore($exchangeRate);

  const text =
    state.status === 'ready'
      ? formatVes(state.rate.value)
      : state.status === 'loading'
        ? 'cargando…'
        : 'no disponible';

  const updated =
    state.status === 'ready' && state.rate.updatedAt
      ? new Date(state.rate.updatedAt).toLocaleDateString('es-VE', { dateStyle: 'medium' })
      : undefined;

  return (
    <span aria-live="polite" title={updated ? `Actualizada: ${updated}` : undefined}>
      Tasa BCV: <span class="tabular-nums">{text}</span>
    </span>
  );
}
