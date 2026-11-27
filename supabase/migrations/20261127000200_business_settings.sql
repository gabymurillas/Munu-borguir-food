-- =============================================================================
-- Borguir Food · Fase 2: datos del negocio y guardado atómico de categorías y promos
-- =============================================================================

-- 1. Datos del negocio (una sola fila) ----------------------------------------
-- Se muestran públicamente en el sitio (footer, horario, Pago Móvil), por eso la lectura
-- es pública. Solo los admins los modifican.
create table public.business_settings (
  id             boolean primary key default true check (id),
  whatsapp       text not null check (whatsapp ~ '^[0-9]{10,15}$'),
  opens          time not null,
  closes         time not null,
  -- Días de atención, ISO 8601: 1 = lunes … 7 = domingo.
  open_days      smallint[] not null default '{1,2,3,4,5,6,7}'
                 check (cardinality(open_days) between 1 and 7 and open_days <@ '{1,2,3,4,5,6,7}'),
  address_label  text not null check (length(trim(address_label)) between 1 and 160),
  street         text not null default '',
  locality       text not null default '',
  region         text not null default '',
  pm_bank        text not null check (length(trim(pm_bank)) between 1 and 60),
  pm_bank_code   text not null check (pm_bank_code ~ '^[0-9]{4}$'),
  pm_phone       text not null check (pm_phone ~ '^[0-9]{10,11}$'),
  pm_id_number   text not null check (pm_id_number ~ '^[VEJGP]?-?[0-9]{5,10}$'),
  updated_at     timestamptz not null default now()
);

create trigger business_settings_touch before update on public.business_settings
  for each row execute function public.touch_updated_at();

alter table public.business_settings enable row level security;
create policy "lectura pública" on public.business_settings
  for select to anon, authenticated using (true);
create policy "escritura admin" on public.business_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
revoke insert, update, delete, truncate on public.business_settings from anon;
revoke insert, delete, truncate on public.business_settings from authenticated;

-- Valores actuales del sitio (src/config/site.ts).
insert into public.business_settings
  (whatsapp, opens, closes, address_label, street, locality, region,
   pm_bank, pm_bank_code, pm_phone, pm_id_number)
values
  ('584124406271', '18:30', '23:00',
   'Bellavista, San Juan de los Morros · urb. Bella Vista', 'Urb. Bella Vista', 'San Juan de los Morros', 'Guárico',
   'Banco de Venezuela', '0102', '04243344673', '8997068')
on conflict (id) do nothing;

-- 2. Categorías: orden, cambios y eliminaciones en una transacción ------------
-- Si una categoría a eliminar todavía tiene productos, la FK lo impide y no se guarda nada.
create function public.save_categories(items jsonb, removed text[] default '{}')
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.categories where id = any (removed);

  insert into public.categories as c
    (id, name, description, icon, layout, allow_toppings, visible, position)
  select
    x ->> 'id',
    x ->> 'name',
    nullif(x ->> 'description', ''),
    x ->> 'icon',
    x ->> 'layout',
    (x ->> 'allow_toppings')::boolean,
    (x ->> 'visible')::boolean,
    (ord - 1)::integer
  from jsonb_array_elements(items) with ordinality as v (x, ord)
  on conflict (id) do update set
    name           = excluded.name,
    description    = excluded.description,
    icon           = excluded.icon,
    layout         = excluded.layout,
    allow_toppings = excluded.allow_toppings,
    visible        = excluded.visible,
    position       = excluded.position;
end;
$$;

-- 3. Promos: se reemplaza la lista completa (orden incluido) -------------------
create function public.save_promos(items jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.promos where true;

  insert into public.promos (kind, product_id, category_id, eyebrow, title, position)
  select
    x ->> 'kind',
    nullif(x ->> 'product_id', ''),
    nullif(x ->> 'category_id', ''),
    x ->> 'eyebrow',
    nullif(x ->> 'title', ''),
    (ord - 1)::integer
  from jsonb_array_elements(items) with ordinality as v (x, ord);
end;
$$;

revoke all on function public.save_categories(jsonb, text[]) from public, anon;
revoke all on function public.save_promos(jsonb) from public, anon;
grant execute on function public.save_categories(jsonb, text[]) to authenticated;
grant execute on function public.save_promos(jsonb) to authenticated;
