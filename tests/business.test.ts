import { describe, expect, it, vi } from 'vitest';
import business from '@/data/business.json';
import rows from './fixtures/supabase-rows.json';
import { assertValidBusiness } from '@/lib/business/schema';
import { formatDays, formatHours, formatTime } from '@/lib/business/format';
import { fetchBusinessFromSupabase, mapBusinessRow } from '@/lib/menu/remote';
import { isOpenAt } from '@/lib/hours';
import { move } from '@/admin/format';
import { validateBusiness } from '@/admin/pages/BusinessPage';

type BusinessRow = Parameters<typeof mapBusinessRow>[0];
const row = (rows as unknown as { business_settings: BusinessRow[] }).business_settings[0]!;

describe('datos del negocio', () => {
  it('src/data/business.json es válido', () => {
    expect(() => assertValidBusiness(business)).not.toThrow();
  });

  it('ida y vuelta: la fila sembrada por la migración equivale a business.json', () => {
    expect(mapBusinessRow(row)).toEqual(business);
  });

  it('recorta la hora de Postgres ("18:30:00" → "18:30") y ordena los días', () => {
    const mapped = mapBusinessRow({ ...row, opens: '09:05:00', open_days: [7, 1, 3] });
    expect(mapped.opens).toBe('09:05');
    expect(mapped.openDays).toEqual([1, 3, 7]);
  });

  it('falla claro si la tabla está vacía', async () => {
    const fetchMock = vi.fn(async () => new Response('[]', { status: 200 }));
    await expect(
      fetchBusinessFromSupabase('https://x.supabase.co', 'k', fetchMock as unknown as typeof fetch),
    ).rejects.toThrow(/vacía/);
  });
});

describe('formato de horario', () => {
  it('formatea horas en 12 h', () => {
    expect(formatTime('18:30')).toBe('6:30 PM');
    expect(formatTime('23:00')).toBe('11 PM');
    expect(formatTime('00:15')).toBe('12:15 AM');
    expect(formatTime('12:00')).toBe('12 PM');
    expect(formatHours('18:30', '23:00')).toBe('6:30 PM – 11 PM');
  });

  it('describe los días de atención', () => {
    expect(formatDays([1, 2, 3, 4, 5, 6, 7])).toBe('Todos los días');
    expect(formatDays([1, 2, 3, 4, 5, 6])).toBe('Lun a Sáb');
    expect(formatDays([2, 3, 4, 5, 6, 7])).toBe('Mar a Dom');
    expect(formatDays([1, 3, 5])).toBe('Lun, Mié y Vie');
    expect(formatDays([6, 7])).toBe('Sáb y Dom');
    expect(formatDays([5])).toBe('Vie');
  });
});

describe('isOpenAt con días de atención', () => {
  const TZ = 'America/Caracas'; // UTC-4
  // 2026-11-30 es lunes.
  it('cerrado el día libre aunque sea la hora', () => {
    const lunes1900 = new Date('2026-11-30T23:00:00Z');
    expect(isOpenAt(lunes1900, '18:30', '23:00', TZ, [2, 3, 4, 5, 6, 7])).toBe(false);
    expect(isOpenAt(lunes1900, '18:30', '23:00', TZ, [1])).toBe(true);
  });

  it('la madrugada pertenece al día en que se abrió', () => {
    const martes0030 = new Date('2026-12-01T04:30:00Z'); // martes 00:30 en Caracas
    expect(isOpenAt(martes0030, '18:30', '01:00', TZ, [1])).toBe(true); // abrió el lunes
    expect(isOpenAt(martes0030, '18:30', '01:00', TZ, [2])).toBe(false); // el lunes no abrió
  });
});

describe('panel', () => {
  it('move reordena sin mutar', () => {
    const list = ['a', 'b', 'c'];
    expect(move(list, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(move(list, 2, 3)).toEqual(['a', 'b', 'c']);
    expect(list).toEqual(['a', 'b', 'c']);
  });

  it('validateBusiness replica las restricciones de la base', () => {
    const ok = { ...row, opens: '18:30', closes: '23:00' };
    expect(validateBusiness(ok)).toEqual({});
    const bad = validateBusiness({
      ...ok,
      whatsapp: '+58 412',
      pm_bank_code: '12',
      open_days: [],
      pm_id_number: 'abc',
    });
    expect(Object.keys(bad).sort()).toEqual([
      'open_days',
      'pm_bank_code',
      'pm_id_number',
      'whatsapp',
    ]);
  });
});
