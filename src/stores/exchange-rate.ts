import { atom, onMount } from 'nanostores';
import { site } from '@/config/site';
import { loadExchangeRate } from '@/lib/exchange-rate';
import type { ExchangeRate } from '@/lib/exchange-rate';

export type RateState =
  { status: 'loading' } | { status: 'ready'; rate: ExchangeRate } | { status: 'unavailable' };

export const $exchangeRate = atom<RateState>({ status: 'loading' });

// Se carga la primera vez que algún componente se suscribe (lazy), una sola vez por página.
onMount($exchangeRate, () => {
  void loadExchangeRate(site.exchangeRate.endpoint, site.exchangeRate.cacheTtlMs).then((rate) => {
    $exchangeRate.set(rate ? { status: 'ready', rate } : { status: 'unavailable' });
  });
});

/** Valor numérico de la tasa o null si aún no está disponible. */
export const rateValue = (state: RateState): number | null =>
  state.status === 'ready' ? state.rate.value : null;
