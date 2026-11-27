import { describe, expect, it } from 'vitest';
import { isOpenAt } from '@/lib/hours';

const TZ = 'America/Caracas'; // UTC-4, sin horario de verano
const at = (utc: string) => new Date(utc);

describe('isOpenAt', () => {
  it('respeta la hora local del negocio', () => {
    expect(isOpenAt(at('2026-01-10T22:29:00Z'), '18:30', '23:00', TZ)).toBe(false); // 18:29
    expect(isOpenAt(at('2026-01-10T22:30:00Z'), '18:30', '23:00', TZ)).toBe(true); // 18:30
    expect(isOpenAt(at('2026-01-11T02:59:00Z'), '18:30', '23:00', TZ)).toBe(true); // 22:59
    expect(isOpenAt(at('2026-01-11T03:00:00Z'), '18:30', '23:00', TZ)).toBe(false); // 23:00
  });

  it('soporta horarios que cruzan la medianoche', () => {
    expect(isOpenAt(at('2026-01-11T04:30:00Z'), '18:30', '01:00', TZ)).toBe(true); // 00:30
    expect(isOpenAt(at('2026-01-11T05:30:00Z'), '18:30', '01:00', TZ)).toBe(false); // 01:30
  });
});
