import { describe, expect, it } from 'vitest';
import { formatMoney, formatRef, formatUsd, formatVes, toCents } from '@/lib/money';

describe('money', () => {
  it('redondea a centavos sin errores de coma flotante', () => {
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(5.65)).toBe(565);
  });

  it('formatea USD y referencia', () => {
    expect(formatUsd(280)).toBe('$2.80');
    expect(formatRef(485)).toBe('REF 4.85');
  });

  it('formatea bolívares con separadores venezolanos', () => {
    expect(formatVes(1234.5)).toBe('Bs. 1.234,50');
  });

  it('cae a USD si no hay tasa', () => {
    expect(formatMoney(280, 'VES', null)).toBe('$2.80');
    expect(formatMoney(100, 'VES', 50)).toBe('Bs. 50,00');
  });
});
