import { describe, expect, it } from 'vitest';
import { parsePrice, priceToInput, slugify, timeAgo, uniqueSlug } from '@/admin/format';
import { parseRoute } from '@/admin/router';

describe('slugify', () => {
  it('genera ids válidos para la base de datos', () => {
    expect(slugify('Borguir Clásica')).toBe('borguir-clasica');
    expect(slugify('  ½ Ración + Papas!! ')).toBe('racion-papas');
    expect(slugify('Pepsi / Golden')).toBe('pepsi-golden');
    expect(slugify('a'.repeat(80))).toHaveLength(60);
  });

  it('evita choques con ids existentes', () => {
    expect(uniqueSlug('Papas', [])).toBe('papas');
    expect(uniqueSlug('Papas', ['papas', 'papas-2'])).toBe('papas-3');
    expect(uniqueSlug('¡!', [])).toBe('item');
  });
});

describe('parsePrice', () => {
  it('acepta formatos que escribe una persona', () => {
    expect(parsePrice('3.5')).toBe(3.5);
    expect(parsePrice('3,50')).toBe(3.5);
    expect(parsePrice(' $4 ')).toBe(4);
    expect(parsePrice('0')).toBe(0);
  });

  it('rechaza montos inválidos', () => {
    for (const bad of ['', 'abc', '-1', '3.555', '1e3', '999999', '3.5.0']) {
      expect(parsePrice(bad), bad).toBeNull();
    }
  });

  it('formatea para el campo', () => {
    expect(priceToInput(2.8)).toBe('2.80');
    expect(priceToInput(null)).toBe('');
  });
});

describe('timeAgo', () => {
  const now = new Date('2026-11-27T20:00:00Z');
  it('describe el tiempo transcurrido', () => {
    expect(timeAgo(new Date('2026-11-27T19:59:40Z'), now)).toBe('hace un momento');
    expect(timeAgo(new Date('2026-11-27T19:57:00Z'), now)).toBe('hace 3 min');
    expect(timeAgo(new Date('2026-11-27T18:00:00Z'), now)).toBe('hace 2 h');
    expect(timeAgo(new Date('2026-11-26T20:00:00Z'), now)).toBe('hace 1 día');
  });
});

describe('parseRoute', () => {
  it('resuelve las rutas del panel', () => {
    expect(parseRoute('')).toEqual({ name: 'products' });
    expect(parseRoute('#/productos')).toEqual({ name: 'products' });
    expect(parseRoute('#/productos/nuevo')).toEqual({ name: 'product', id: null });
    expect(parseRoute('#/productos/borguir-doble')).toEqual({
      name: 'product',
      id: 'borguir-doble',
    });
    expect(parseRoute('#/toppings')).toEqual({ name: 'toppings' });
    expect(parseRoute('#/cualquier-cosa')).toEqual({ name: 'products' });
  });
});
