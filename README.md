# Borguir Food — Menú web

Menú digital de Borguir Food (San Juan de los Morros). El cliente arma su pedido, ve precios en USD o Bs (tasa oficial BCV) y lo envía por WhatsApp.

**Stack:** [Astro](https://astro.build) (sitio estático) · islas en [Preact](https://preactjs.com) · [Tailwind CSS v4](https://tailwindcss.com) · [nanostores](https://github.com/nanostores/nanostores) · Zod · Vitest · Netlify.

## Requisitos

- Node.js **22.23.4 o superior** (`.nvmrc`). Con nvm: `nvm use`.

## Comandos

| Comando           | Qué hace                                                      |
| ----------------- | ------------------------------------------------------------- |
| `npm install`     | Instala dependencias                                          |
| `npm run dev`     | Servidor local en `http://localhost:4321`                     |
| `npm run build`   | Genera el sitio en `dist/` (falla si `menu.json` es inválido) |
| `npm run preview` | Sirve el build localmente                                     |
| `npm test`        | Tests unitarios (Vitest)                                      |
| `npm run check`   | Chequeo de tipos de TypeScript y Astro                        |
| `npm run format`  | Formatea el código con Prettier                               |
| `npm run verify`  | `check` + `test` + `format:check` (correr antes de un PR)     |

## Cómo cambiar el menú

El dueño lo cambia desde el **panel `/admin`** (celular o computadora): productos, precios, fotos, "Agotado", toppings, categorías (orden, formato, visibilidad), promos y datos del negocio (horario y días, dirección, WhatsApp, Pago Móvil). Al tocar **Guardar y publicar** el sitio se regenera y el menú público se actualiza en 1–2 minutos.

```
Panel /admin ──escribe──▶ Supabase (Postgres + RLS)
     │                          ▲
     └─ POST /api/publish ─▶ Netlify build hook ─▶ build lee el menú ─▶ sitio estático
        (función: verifica que sea admin)
```

- El sitio público **no consulta la base de datos**: el menú se incrusta al compilar. Si Supabase falla, el menú sigue en línea.
- Sin credenciales, `npm run dev` usa `src/data/menu.json` y `src/data/business.json` (datos de ejemplo). En Netlify, si faltan, el build falla a propósito para no publicar un menú viejo.
- `src/data/menu.json` también es la carga inicial de la base: `npm run db:seed:generate` crea `supabase/seed.sql`.

`src/config/site.ts` solo guarda lo que no cambia (nombre, zona horaria, API de la tasa). Horario, dirección, WhatsApp y Pago Móvil salen de la tabla `business_settings` (ver `src/config/business.ts`).

## Puesta en marcha de Supabase y del panel

Se hace una sola vez.

1. **Migraciones.** Supabase → SQL Editor → ejecuta, en orden, `supabase/migrations/20261127000100_menu_admin.sql` (menú, permisos RLS, `save_product`, bucket de fotos; las tablas del sitio anterior se renombran a `legacy_*` sin borrarse) y `supabase/migrations/20261127000200_business_settings.sql` (datos del negocio, `save_categories`, `save_promos`).
2. **Datos iniciales.** En el SQL Editor ejecuta `supabase/seed.sql`.
3. **Cuenta del dueño.** Supabase → Authentication → Users → _Add user_ (correo + contraseña, marca _Auto Confirm User_). Luego en el SQL Editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'correo-del-dueno@ejemplo.com';
   ```
4. **Recuperación de contraseña.** Authentication → URL Configuration: _Site URL_ = la URL del sitio y agrega `https://TU-SITIO/admin/` a _Redirect URLs_.
5. **Build hook.** Netlify → Site configuration → Build & deploy → Build hooks → _Add build hook_ (rama `main`). Copia la URL.
6. **Variables en Netlify** (Site configuration → Environment variables):
   | Variable                   | Valor                                               |
   | -------------------------- | --------------------------------------------------- |
   | `PUBLIC_SUPABASE_URL`      | Supabase → Project Settings → API → Project URL     |
   | `PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` `public` |
   | `NETLIFY_BUILD_HOOK_URL`   | La URL del paso 5 (secreta: solo la usa la función) |
7. Despliega y entra a `https://TU-SITIO/admin/`.

La clave `anon` es pública por diseño. Lo que protege los datos son las políticas RLS: solo los usuarios en `public.admins` pueden escribir. **Nunca** uses la clave `service_role` en el sitio ni en Netlify.

## Estructura

```
src/
├── assets/patterns/   Patrón de fondo (SVG usado como máscara CSS)
├── components/
│   ├── cart/          Botón, barra y resumen del pedido
│   ├── checkout/      Formulario de pedido y Pago Móvil
│   ├── icons/         Íconos de la marca y de interfaz
│   ├── layout/        Header, footer, logo, estado abierto/cerrado, moneda
│   ├── menu/          Catálogo, tarjetas, buscador, categorías, hoja de detalle
│   └── ui/            Piezas genéricas (precio, selector de cantidad)
├── admin/             Panel /admin (isla Preact + supabase-js): páginas, componentes, datos
├── config/            site.ts (datos fijos) · business.ts (horario, dirección, pagos: desde Supabase)
├── data/              menu.json y business.json: datos de ejemplo y carga inicial
├── hooks/             Hooks de Preact
├── layouts/           Layout base (SEO, datos estructurados)
├── lib/               Lógica pura y testeada: menú, dinero, carrito, pedido, tasa, horario
├── pages/             Rutas: / · /pedido · /admin · 404
├── stores/            Estado compartido entre islas (carrito, moneda, tasa, UI)
└── styles/global.css  Tokens de marca y estilos base
netlify/functions/     POST /api/publish (verifica admin y dispara el build hook)
supabase/              Migraciones SQL y seed generado
scripts/               generate-seed.mjs
tests/                 Tests unitarios (lógica, mapeo de Supabase, utilidades del panel)
```

### Decisiones

- **Sitio estático con base de datos solo en build.** El menú se compila en el HTML (carga rápida con datos móviles); Supabase solo se consulta al compilar y desde el panel.
- **Ids legibles y fijos** (`borguir-doble`): el carrito del cliente los guarda, por eso no cambian al renombrar un producto.
- **Montos en centavos.** Evita errores de redondeo. La conversión a Bs se hace solo al mostrar.
- **El carrito guarda ids, no precios.** Si cambia un precio, el carrito guardado se recalcula con el menú vigente.
- **Islas mínimas.** Solo se hidrata lo interactivo (catálogo, carrito, checkout). Zod se usa en build y tests, no llega al navegador.
- **Tasa BCV** de `ve.dolarapi.com`, guardada 30 min en `localStorage`. Si la API falla, se usa la última tasa conocida y, si nunca hubo una, el sitio sigue en USD.

## Despliegue

Netlify lee `netlify.toml`: `npm run build` → publica `dist/` con Node 22. Cada PR genera un deploy preview.

## Pendientes

- Fotos reales de los productos (se suben desde el panel).
- Imagen para compartir en redes (`og:image`, 1200×630).
