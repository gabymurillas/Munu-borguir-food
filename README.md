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

## Panel del local (`/admin`)

El dueño entra en **`/admin`** con su contraseña y puede cambiar precios, fotos, agregar o eliminar productos y marcar **Agotado**. Los cambios se acumulan como borrador y, al tocar **Publicar**, se guardan en un solo commit en GitHub; Netlify vuelve a publicar el sitio en 1–2 minutos.

**Cómo funciona la seguridad:** la contraseña nunca está en el código de la página. La revisa una función de Netlify (`netlify/functions/admin.ts`) contra un hash scrypt y abre una sesión en una cookie `HttpOnly` firmada (7 días). El token de GitHub solo vive en las variables de Netlify.

**Configuración (una sola vez):**

1. `npm run admin:hash` (te pide la contraseña, oculta y dos veces) → copia `ADMIN_PASSWORD_HASH` y `ADMIN_SESSION_SECRET`.
2. En GitHub, crea un token _fine-grained_ con acceso **solo a este repositorio** y permiso **Contents: Read and write**.
3. En Netlify → _Site configuration → Environment variables_, agrega las variables de [`.env.example`](.env.example): `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET`, `ADMIN_NAME`, `GITHUB_TOKEN`, `GITHUB_REPO`, `GITHUB_BRANCH`.
4. Vuelve a desplegar.

**Probar en local:** copia `.env.example` como `.env`, llena las dos primeras variables y corre `npm run dev`. Sin `GITHUB_TOKEN`, el panel guarda en los archivos del proyecto.

## Cómo cambiar el menú a mano

Todo el menú vive en **`src/data/menu.json`** (el panel edita este mismo archivo). Para cambiar un precio, edita el número y publica.

```jsonc
// Producto con un solo precio (en USD)
{ "id": "borguir-clasica", "categoryId": "hamburguesas", "name": "Borguir Clásica", "price": 2.8 }

// Producto con opciones
{ "id": "papas-fritas", "categoryId": "papas", "name": "Papas fritas",
  "variants": [{ "id": "media", "label": "½ ración", "price": 2.5 }, { "id": "racion", "label": "Ración", "price": 4.5 }] }
```

- `featured: true` lo muestra en "Los más pedidos". `badge` agrega una etiqueta corta ("Top"). `soldOut: true` lo marca como agotado.
- `group` en una categoría junta varias bajo un mismo chip (ej. todos los combos en "Combos").
- Los toppings se ofrecen en las categorías con `"allowToppings": true`.
- `promos` define los banners: el primero es el principal.
- `image` (opcional) es una ruta dentro de `public/`, ej. `"/images/productos/mc-borguir.webp"` (WebP o JPG, 800×600; el panel la recorta y comprime sola: WebP en Chrome/Android, JPG en Safari/iPhone).

El build valida el archivo (ids únicos, categorías existentes, precios válidos) y muestra exactamente qué está mal.

Los datos del negocio (horario, dirección, WhatsApp, Pago Móvil) están en **`src/config/site.ts`**.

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
├── config/site.ts     Datos del negocio
├── data/menu.json     Menú (fuente de verdad)
├── hooks/             Hooks de Preact
├── layouts/           Layout base (SEO, datos estructurados)
├── lib/               Lógica pura y testeada: menú, dinero, carrito, pedido, tasa, horario
├── pages/             Rutas: / · /pedido · 404
├── stores/            Estado compartido entre islas (carrito, moneda, tasa, UI)
└── styles/global.css  Tokens de marca y estilos base
tests/                 Tests unitarios de src/lib
```

### Decisiones

- **Sitio estático, sin base de datos.** El menú se compila en el HTML: carga rápida con datos móviles y nada que mantener en un servidor. Si más adelante el dueño necesita editar precios sin desarrollador, solo hay que cambiar el origen de los datos en `src/lib/menu/catalog.ts`.
- **Montos en centavos.** Evita errores de redondeo. La conversión a Bs se hace solo al mostrar.
- **El carrito guarda ids, no precios.** Si cambia un precio, el carrito guardado se recalcula con el menú vigente.
- **Islas mínimas.** Solo se hidrata lo interactivo (catálogo, carrito, checkout). Zod se usa en build y tests, no llega al navegador.
- **Tasa BCV** de `ve.dolarapi.com`, guardada 30 min en `localStorage`. Si la API falla, se usa la última tasa conocida y, si nunca hubo una, el sitio sigue en USD.

## Despliegue

Netlify lee `netlify.toml`: `npm run build` → publica `dist/` con Node 22. Cada PR genera un deploy preview.

## Pendientes

- Fotos del resto de productos (se pueden subir desde `/admin`).
- Imagen para compartir en redes (`og:image`, 1200×630).
