/**
 * Utilidades de dinero. Los montos en USD se manejan en centavos enteros para evitar
 * errores de coma flotante (0.1 + 0.2). La conversión a bolívares se hace solo al mostrar.
 */

export type Currency = 'USD' | 'VES';

export const toCents = (amount: number): number => Math.round(amount * 100);

const usdFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const vesFormatter = new Intl.NumberFormat('es-VE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatUsd = (cents: number): string => usdFormatter.format(cents / 100);

export const usdCentsToVes = (cents: number, rate: number): number => (cents / 100) * rate;

export const formatVes = (bolivares: number): string => `Bs. ${vesFormatter.format(bolivares)}`;

/** Formatea un monto en la moneda pedida; si no hay tasa, cae a USD. */
export function formatMoney(cents: number, currency: Currency, rate: number | null): string {
  if (currency === 'VES' && rate) return formatVes(usdCentsToVes(cents, rate));
  return formatUsd(cents);
}

/** Precio de referencia como en el menú impreso: "REF 4.85". */
export const formatRef = (cents: number): string => `REF ${(cents / 100).toFixed(2)}`;
