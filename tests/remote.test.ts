import { describe, expect, it, vi } from 'vitest';
import rawMenu from '@/data/menu.json';
import rows from './fixtures/supabase-rows.json';
import { fetchMenuFromSupabase, mapRowsToMenu } from '@/lib/menu/remote';
import { normalizeMenu } from '@/lib/menu/normalize';
import { assertValidMenu, type MenuInput } from '@/lib/menu/schema';

// Las filas del fixture salen de una base PostgreSQL real cargada con supabase/seed.sql.
type Rows = Parameters<typeof mapRowsToMenu>[0];
// El fixture también trae business_settings (lo usa tests/business.test.ts).
const fixture = rows as unknown as Rows;

describe('mapRowsToMenu', () => {
  it('produce un menú válido', () => {
    expect(() => assertValidMenu(mapRowsToMenu(fixture))).not.toThrow();
  });

  it('ida y vuelta: menu.json → seed → base → menú equivale al original', () => {
    const fromDb = normalizeMenu(mapRowsToMenu(fixture));
    const fromJson = normalizeMenu(rawMenu as MenuInput);
    expect(fromDb).toEqual(fromJson);
  });

  it('convierte numeric en texto (PostgREST) a número', () => {
    const menu = mapRowsToMenu({
      ...fixture,
      toppings: [{ id: 'tocineta', name: 'Tocineta', price: '0.40', available: true }],
    });
    expect(menu.toppings[0]?.price).toBe(0.4);
  });
});

describe('normalizeMenu con disponibilidad', () => {
  const base = mapRowsToMenu(fixture);

  it('oculta categorías no visibles y sus productos', () => {
    const menu = normalizeMenu({
      ...base,
      categories: base.categories.map((c) => (c.id === 'bebidas' ? { ...c, visible: false } : c)),
    });
    expect(menu.categories.some((c) => c.id === 'bebidas')).toBe(false);
    expect(menu.products.some((p) => p.categoryId === 'bebidas')).toBe(false);
  });

  it('mantiene productos agotados (se muestran como "Agotado") pero quita su banner', () => {
    const menu = normalizeMenu({
      ...base,
      products: base.products.map((p) => (p.id === 'combo-2' ? { ...p, available: false } : p)),
    });
    expect(menu.products.find((p) => p.id === 'combo-2')?.available).toBe(false);
    expect(menu.promos.some((p) => p.kind === 'product' && p.product.id === 'combo-2')).toBe(false);
  });

  it('excluye toppings no disponibles', () => {
    const menu = normalizeMenu({
      ...base,
      toppings: base.toppings.map((t) => (t.id === 'tocineta' ? { ...t, available: false } : t)),
    });
    expect(menu.toppings.some((t) => t.id === 'tocineta')).toBe(false);
  });
});

describe('fetchMenuFromSupabase', () => {
  it('consulta las 4 tablas con la clave anon y mapea el resultado', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const table = String(input).split('/rest/v1/')[1]?.split('?')[0] as keyof Rows;
      return new Response(JSON.stringify(fixture[table]), { status: 200 });
    });
    const menu = await fetchMenuFromSupabase(
      'https://x.supabase.co/',
      'anon-key',
      fetchMock as typeof fetch,
    );
    expect(fetchMock).toHaveBeenCalledTimes(4);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/^https:\/\/x\.supabase\.co\/rest\/v1\//);
    expect((init.headers as Record<string, string>).apikey).toBe('anon-key');
    expect(menu.products).toHaveLength(32);
  });

  it('falla con un mensaje claro si Supabase responde error', async () => {
    const fetchMock = vi.fn(async () => new Response('permission denied', { status: 401 }));
    await expect(
      fetchMenuFromSupabase('https://x.supabase.co', 'k', fetchMock as unknown as typeof fetch),
    ).rejects.toThrow(/401/);
  });
});
