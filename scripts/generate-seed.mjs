#!/usr/bin/env node
/**
 * Genera supabase/seed.sql a partir de src/data/menu.json (carga inicial del menú en Supabase).
 * Uso: npm run db:seed:generate
 *
 * Es idempotente: usa ON CONFLICT DO NOTHING, así que no pisa cambios hechos desde el panel.
 */
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const menu = JSON.parse(await readFile(new URL('src/data/menu.json', root), 'utf8'));

const lit = (value) =>
  value === undefined || value === null
    ? 'null'
    : typeof value === 'number' || typeof value === 'boolean'
      ? String(value)
      : `'${String(value).replaceAll("'", "''")}'`;

const rows = (items) => items.map((cols) => `  (${cols.map(lit).join(', ')})`).join(',\n');

const sql = `-- Generado por scripts/generate-seed.mjs desde src/data/menu.json. No editar a mano.
begin;

insert into public.categories (id, name, description, icon, layout, allow_toppings, position) values
${rows(menu.categories.map((c, i) => [c.id, c.name, c.description, c.icon, c.layout ?? 'grid', c.allowToppings ?? false, i]))}
on conflict (id) do nothing;

insert into public.products (id, category_id, name, description, price, featured, badge, position) values
${rows(menu.products.map((p, i) => [p.id, p.categoryId, p.name, p.description, p.price ?? null, p.featured ?? false, p.badge, i]))}
on conflict (id) do nothing;

insert into public.product_variants (product_id, id, label, price, position) values
${rows(menu.products.flatMap((p) => (p.variants ?? []).map((v, i) => [p.id, v.id, v.label, v.price, i])))}
on conflict (product_id, id) do nothing;

insert into public.toppings (id, name, price, position) values
${rows(menu.toppings.map((t, i) => [t.id, t.name, t.price, i]))}
on conflict (id) do nothing;

insert into public.promos (kind, product_id, category_id, eyebrow, title, position)
select v.kind, v.product_id, v.category_id, v.eyebrow, v.title, v.position
from (values
${rows(menu.promos.map((p, i) => [p.kind, p.kind === 'product' ? p.productId : null, p.kind === 'category' ? p.categoryId : null, p.eyebrow, p.title ?? null, i]))}
) as v (kind, product_id, category_id, eyebrow, title, position)
where not exists (select 1 from public.promos);

commit;
`;

await writeFile(new URL('supabase/seed.sql', root), sql);
console.log('supabase/seed.sql generado');
