// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';

/**
 * Solo en `npm run dev`: sirve /api/admin/* con la misma función de Netlify, para probar el
 * panel sin instalar Netlify CLI. Lee ADMIN_* (y opcionalmente GITHUB_*) de `.env`; sin
 * GITHUB_TOKEN guarda en los archivos locales del proyecto.
 */
function adminDevApi() {
  return {
    name: 'admin-dev-api',
    apply: /** @type {const} */ ('serve'),
    /** @param {import('vite').ViteDevServer} server */
    configureServer(server) {
      Object.assign(process.env, loadEnv('development', process.cwd(), ''), {
        NETLIFY_DEV: 'true',
      });
      server.middlewares.use('/api/admin', async (req, res) => {
        try {
          const { default: handler } = await server.ssrLoadModule('/netlify/functions/admin.ts');
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (typeof value === 'string') headers.set(key, value);
          }
          const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
          const response = await handler(
            new Request(`http://${req.headers.host}/api/admin${req.url}`, {
              method: req.method,
              headers,
              body: hasBody ? Buffer.concat(chunks) : undefined,
            }),
          );
          res.statusCode = response.status;
          response.headers.forEach((/** @type {string} */ value, /** @type {string} */ key) =>
            res.setHeader(key, value),
          );
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          console.error(err);
          res.statusCode = 500;
          res.end('{"error":"Error en la API local"}');
        }
      });
    },
  };
}

// Netlify expone la URL pública del sitio en `URL` durante el build.
const site = process.env.URL ?? 'http://localhost:4321';

export default defineConfig({
  site,
  integrations: [preact(), sitemap({ filter: (page) => !page.includes('/admin') })],
  vite: {
    plugins: [tailwindcss(), adminDevApi()],
  },
});
