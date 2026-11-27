import { persistentAtom } from '@nanostores/persistent';
import type { Currency } from '@/lib/money';

export const $currency = persistentAtom<Currency>('bf:currency', 'USD', {
  encode: (value) => value,
  decode: (value) => (value === 'VES' ? 'VES' : 'USD'),
});

export const toggleCurrency = (): void => $currency.set($currency.get() === 'USD' ? 'VES' : 'USD');
