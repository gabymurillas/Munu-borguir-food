-- Generado por scripts/generate-seed.mjs desde src/data/menu.json. No editar a mano.
begin;

insert into public.categories (id, name, description, icon, layout, allow_toppings, position) values
  ('hamburguesas', 'Hamburguesas', 'Todas con papitas, salsas tradicionales y salsa de la casa.', 'burger', 'grid', true, 0),
  ('perros', 'Perros', 'Con salchicha winner y salsa de la casa.', 'hotdog', 'grid', true, 1),
  ('terneritos', 'Terneritos', null, 'hotdog', 'grid', true, 2),
  ('combos', 'Combos Borguir''s', 'Con refresco de 400 ml.', 'combo', 'list', false, 3),
  ('combos-perros', 'Combo perros', 'Con refresco de 400 ml.', 'hotdog', 'list', false, 4),
  ('combos-hamburguesas', 'Combo hamburguesas', 'Con refresco de 400 ml.', 'combo', 'list', false, 5),
  ('combos-fries', 'Combos fries', 'Tu Borguir favorita con papas fritas.', 'fries', 'list', false, 6),
  ('papas', 'Papas fritas', null, 'fries', 'grid', false, 7),
  ('bebidas', 'Bebidas', null, 'drink', 'list', false, 8)
on conflict (id) do nothing;

insert into public.products (id, category_id, name, description, price, featured, badge, position) values
  ('borguir-clasica', 'hamburguesas', 'Borguir Clásica', 'Carne, lechuga, cebolla caramelizada, papitas, salsas tradicionales y salsa de la casa.', 2.8, false, null, 0),
  ('borguir-chicken', 'hamburguesas', 'Borguir Chicken', 'Pollo, lechuga, cebolla caramelizada, papitas, salsas tradicionales y salsa de la casa.', 3.2, false, null, 1),
  ('mc-borguir', 'hamburguesas', 'MC Borguir', 'Carne, queso americano, lechuga, cebolla caramelizada o cruda, papitas, salsas tradicionales y salsa de la casa.', 3.5, true, 'Top', 2),
  ('especial-proteica', 'hamburguesas', 'Especial Proteica', 'Carne, huevo, tocineta, queso americano, jamón, lechuga, cebolla caramelizada, papitas, salsas tradicionales y salsa de la casa.', 5.2, false, null, 3),
  ('chicken-s', 'hamburguesas', 'Chicken (S)', 'Pollo, huevo, tocineta, queso americano, jamón, lechuga, cebolla caramelizada, papitas, salsas tradicionales y salsa de la casa.', 5.65, false, null, 4),
  ('borguir-doble', 'hamburguesas', 'Borguir Doble', 'Doble carne, huevo, tocineta, doble queso americano, jamón, lechuga, cebolla caramelizada, papitas, salsas tradicionales y salsa de la casa.', 7.2, true, null, 5),
  ('borguir-mixta', 'hamburguesas', 'Borguir Mixta', 'Carne, pollo, huevo, tocineta, doble queso americano, jamón, lechuga, cebolla caramelizada, papitas, salsas tradicionales y salsa de la casa.', 7.8, false, null, 6),
  ('perro-normal', 'perros', 'Perro Normal', 'Salchicha winner, cebolla, ensalada, papitas, queso y salsa de la casa.', null, false, null, 7),
  ('perro-especial', 'perros', 'Perro Especial', 'Salchicha winner, tocineta, jamón, queso amarillo, cebolla, ensalada, papitas y salsa de la casa.', null, true, null, 8),
  ('ternerito-mixto', 'terneritos', 'Ternerito Mixto', 'Carne, pollo, ensalada de lechuga y tomate, papitas, queso amarillo, jamón, tocineta, salsas tradicionales y salsa de la casa.', 3.9, true, null, 9),
  ('combo-1', 'combos', 'Combo 1', '1 perro normal + 1 perro especial + refresco de 400 ml.', 4.55, false, null, 10),
  ('combo-2', 'combos', 'Combo 2', '1 perro normal + 1 hamburguesa normal + refresco de 400 ml.', 4.85, false, null, 11),
  ('combo-2-perros-normales', 'combos-perros', '2 Perros normales + refresco', '2 perros normales + refresco de 400 ml.', 3.4, false, null, 12),
  ('combo-2-perros-especiales', 'combos-perros', '2 Perros especiales + refresco', '2 perros especiales + refresco de 400 ml.', 5.45, false, null, 13),
  ('combo-clasica-refresco', 'combos-hamburguesas', 'Borguir Clásica + refresco', null, 3.4, false, null, 14),
  ('combo-chicken-refresco', 'combos-hamburguesas', 'Borguir Chicken + refresco', null, 3.85, false, null, 15),
  ('combo-mc-refresco', 'combos-hamburguesas', 'MC Borguir + refresco', null, 3.85, false, null, 16),
  ('combo-proteica-refresco', 'combos-hamburguesas', 'Borguir Proteica + refresco', null, 5.75, false, null, 17),
  ('combo-special-chicken-refresco', 'combos-hamburguesas', 'Special Chicken + refresco', null, 6.15, false, null, 18),
  ('combo-doble-refresco', 'combos-hamburguesas', 'Borguir Doble + refresco', null, 7.5, false, null, 19),
  ('combo-mixta-refresco', 'combos-hamburguesas', 'Borguir Mixta + refresco', null, 8.2, false, null, 20),
  ('combo-clasica-papas', 'combos-fries', 'Borguir Clásica + papas', null, 3.8, false, null, 21),
  ('combo-chicken-papas', 'combos-fries', 'Borguir Chicken + papas', null, 4.2, false, null, 22),
  ('combo-mc-papas', 'combos-fries', 'MC Borguir + papas', null, 4.5, false, null, 23),
  ('combo-proteica-papas', 'combos-fries', 'Borguir Proteica + papas', null, 6.25, false, null, 24),
  ('combo-special-chicken-papas', 'combos-fries', 'Special Chicken + papas', null, 6.65, false, null, 25),
  ('combo-doble-papas', 'combos-fries', 'Borguir Doble + papas', null, 8.2, false, null, 26),
  ('combo-mixta-papas', 'combos-fries', 'Borguir Mixta + papas', null, 8.8, false, null, 27),
  ('papas-fritas', 'papas', 'Papas fritas', null, null, false, null, 28),
  ('glup-400', 'bebidas', 'Glup 400 ml', null, 0.7, false, null, 29),
  ('glup-1l', 'bebidas', 'Glup 1 litro', null, 0.9, false, null, 30),
  ('pepsi-golden', 'bebidas', 'Pepsi / Golden', null, 1.2, false, null, 31)
on conflict (id) do nothing;

insert into public.product_variants (product_id, id, label, price, position) values
  ('perro-normal', 'x1', '1 perro', 1.4, 0),
  ('perro-normal', 'x2', '2 perros', 2.8, 1),
  ('perro-especial', 'x1', '1 perro', 2.5, 0),
  ('perro-especial', 'x2', '2 perros', 5, 1),
  ('papas-fritas', 'media', '½ ración', 2.5, 0),
  ('papas-fritas', 'racion', 'Ración', 4.5, 1)
on conflict (product_id, id) do nothing;

insert into public.toppings (id, name, price, position) values
  ('cebolla-caramelizada', 'Cebolla caramelizada', 0.3, 0),
  ('pepinillos', 'Pepinillos', 0.3, 1),
  ('queso-amarillo', 'Queso amarillo', 0.4, 2),
  ('tocineta', 'Tocineta', 0.4, 3),
  ('queso-americano', 'Queso americano', 0.45, 4)
on conflict (id) do nothing;

insert into public.promos (kind, product_id, category_id, eyebrow, title, position)
select v.kind, v.product_id, v.category_id, v.eyebrow, v.title, v.position
from (values
  ('product', 'combo-2', null, 'Combos Borguir''s', null, 0),
  ('product', 'combo-1', null, 'Combo 1', null, 1),
  ('category', null, 'combos-fries', 'Combos fries', 'Tu Borguir favorita con papas', 2)
) as v (kind, product_id, category_id, eyebrow, title, position)
where not exists (select 1 from public.promos);

commit;
