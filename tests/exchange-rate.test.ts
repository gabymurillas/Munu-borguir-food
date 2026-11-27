import { describe, expect, it } from 'vitest';
import { parseRateResponse } from '@/lib/exchange-rate';

describe('parseRateResponse', () => {
  it('lee la respuesta de ve.dolarapi.com', () => {
    expect(
      parseRateResponse({ promedio: 245.67, fechaActualizacion: '2026-11-27T12:00:00Z' }),
    ).toEqual({
      value: 245.67,
      updatedAt: '2026-11-27T12:00:00Z',
    });
  });

  it('rechaza valores inválidos', () => {
    expect(parseRateResponse({ promedio: 0 })).toBeNull();
    expect(parseRateResponse({ promedio: '245' })).toBeNull();
    expect(parseRateResponse(null)).toBeNull();
  });
});
