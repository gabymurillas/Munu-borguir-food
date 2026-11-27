-- =============================================================================
-- Borguir Food · Fase 1: esquema del menú, administradores y permisos (RLS)
--
-- Modelo de seguridad:
--   * Cualquiera (rol anon) puede LEER el menú: el sitio lo descarga al compilar.
--   * Solo los usuarios listados en public.admins pueden ESCRIBIR.
--   * Las tablas del sitio anterior se renombran a legacy_* (no se borra nada).
-- =============================================================================

-- 0. Conservar las tablas del sitio anterior sin borrarlas --------------------
do $$
begin
  if to_regclass('public.prices') is not null then
    alter table public.prices rename to legacy_prices;
  end if;
  if to_regclass('public.products') is not null
     and not exists (select 1 from information_schema.columns
                     where table_schema = 'public' and table_name = 'products' and column_name = 'available') then
    alter table public.products rename to legacy_products;
  end if;
  if to_regclass('public.categories') is not null
     and not exists (select 1 from information_schema.columns
                     where table_schema = 'public' and table_name = 'categories' and column_name = 'layout') then
    alter table public.categories rename to legacy_categories;
  end if;
end $$;

-- Las tablas legacy quedan de solo lectura para todos menos el dueño de la base.
do $$
declare t text;
begin
  foreach t in array array['legacy_prices', 'legacy_products', 'legacy_categories'] loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke insert, update, delete, truncate on public.%I from anon, authenticated', t);
    end if;
  end loop;
end $$;

-- 1. Administradores ----------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- security definer: las políticas pueden consultar admins aunque el usuario no tenga acceso a la tabla.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 2. Menú ---------------------------------------------------------------------
-- Los ids de categorías, productos y toppings son slugs legibles (ej. "borguir-doble"):
-- el carrito del cliente los guarda en su navegador, así que no deben cambiar.
create domain public.slug as text
  check (value ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(value) <= 60);

create table public.categories (
  id             public.slug primary key,
  name           text not null check (length(trim(name)) between 1 and 60),
  description    text check (description is null or length(description) <= 200),
  icon           text not null default 'burger' check (icon in ('burger', 'hotdog', 'fries', 'drink', 'combo')),
  layout         text not null default 'grid' check (layout in ('grid', 'list')),
  allow_toppings boolean not null default false,
  visible        boolean not null default true,
  position       integer not null default 0,
  updated_at     timestamptz not null default now()
);

create table public.products (
  id          public.slug primary key,
  category_id public.slug not null references public.categories (id) on update cascade on delete restrict,
  name        text not null check (length(trim(name)) between 1 and 80),
  description text check (description is null or length(description) <= 300),
  image_url   text check (image_url is null or image_url ~ '^https://'),
  -- Precio único en USD. Null cuando el producto tiene variantes (ver product_variants).
  price       numeric(8, 2) check (price is null or price >= 0),
  featured    boolean not null default false,
  badge       text check (badge is null or length(badge) between 1 and 12),
  available   boolean not null default true,
  position    integer not null default 0,
  updated_at  timestamptz not null default now()
);
create index products_category_idx on public.products (category_id, position);

create table public.product_variants (
  product_id public.slug not null references public.products (id) on update cascade on delete cascade,
  id         public.slug not null,
  label      text not null check (length(trim(label)) between 1 and 40),
  price      numeric(8, 2) not null check (price >= 0),
  position   integer not null default 0,
  primary key (product_id, id)
);

create table public.toppings (
  id         public.slug primary key,
  name       text not null check (length(trim(name)) between 1 and 60),
  price      numeric(8, 2) not null check (price >= 0),
  available  boolean not null default true,
  position   integer not null default 0,
  updated_at timestamptz not null default now()
);

create table public.promos (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('product', 'category')),
  product_id  public.slug references public.products (id) on update cascade on delete cascade,
  category_id public.slug references public.categories (id) on update cascade on delete cascade,
  eyebrow     text not null check (length(trim(eyebrow)) between 1 and 40),
  title       text check (title is null or length(title) <= 120),
  position    integer not null default 0,
  check (
    (kind = 'product' and product_id is not null and category_id is null) or
    (kind = 'category' and category_id is not null and product_id is null and title is not null)
  )
);

-- Registro de publicaciones (para mostrar "Publicado hace X min" en el panel).
create table public.publish_events (
  id           bigint generated always as identity primary key,
  requested_by uuid default auth.uid() references auth.users (id) on delete set null,
  requested_at timestamptz not null default now()
);

-- updated_at automático
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger categories_touch before update on public.categories for each row execute function public.touch_updated_at();
create trigger products_touch   before update on public.products   for each row execute function public.touch_updated_at();
create trigger toppings_touch   before update on public.toppings   for each row execute function public.touch_updated_at();

-- 3. Permisos (RLS) -------------------------------------------------------------
alter table public.admins           enable row level security;
alter table public.categories       enable row level security;
alter table public.products         enable row level security;
alter table public.product_variants enable row level security;
alter table public.toppings         enable row level security;
alter table public.promos           enable row level security;
alter table public.publish_events   enable row level security;

-- Cada admin puede verse a sí mismo (el panel lo usa para saber si tiene acceso).
create policy "admins: ver la propia fila" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['categories', 'products', 'product_variants', 'toppings', 'promos'] loop
    execute format('create policy "lectura pública" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "escritura admin" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

create policy "publicaciones: admin" on public.publish_events
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Defensa extra: anon nunca escribe, aunque alguien agregue una política por error.
revoke insert, update, delete, truncate on
  public.admins, public.categories, public.products, public.product_variants,
  public.toppings, public.promos, public.publish_events
from anon;
revoke insert, update, delete, truncate on public.admins from authenticated;

-- 4. Fotos de productos (Supabase Storage) ------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "fotos: lectura pública" on storage.objects
  for select to anon, authenticated using (bucket_id = 'product-images');
create policy "fotos: admin sube" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
create policy "fotos: admin modifica" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_admin());
create policy "fotos: admin borra" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

-- 5. Guardado atómico de un producto con sus variantes ------------------------
-- security invoker: corre con los permisos de quien llama, así que las políticas RLS
-- de arriba aplican (solo un admin puede guardar).
create function public.save_product(p jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id public.slug := p ->> 'id';
begin
  insert into public.products as t
    (id, category_id, name, description, image_url, price, featured, badge, available, position)
  values (
    v_id,
    p ->> 'category_id',
    p ->> 'name',
    nullif(p ->> 'description', ''),
    nullif(p ->> 'image_url', ''),
    (p ->> 'price')::numeric,
    coalesce((p ->> 'featured')::boolean, false),
    nullif(p ->> 'badge', ''),
    coalesce((p ->> 'available')::boolean, true),
    coalesce((select max(position) + 1 from public.products where category_id = p ->> 'category_id'), 0)
  )
  on conflict (id) do update set
    category_id = excluded.category_id,
    name        = excluded.name,
    description = excluded.description,
    image_url   = excluded.image_url,
    price       = excluded.price,
    featured    = excluded.featured,
    badge       = excluded.badge,
    available   = excluded.available;

  delete from public.product_variants where product_id = v_id;

  insert into public.product_variants (product_id, id, label, price, position)
  select v_id, x ->> 'id', x ->> 'label', (x ->> 'price')::numeric, (ord - 1)::integer
  from jsonb_array_elements(coalesce(p -> 'variants', '[]'::jsonb)) with ordinality as v (x, ord);
end;
$$;

revoke all on function public.save_product(jsonb) from public, anon;
grant execute on function public.save_product(jsonb) to authenticated;
