import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv, type Plugin } from 'vite';
import { loadMenuData } from './src/lib/menu/load';

// .env local + variables del sistema (Netlify las inyecta en process.env).
const env = { ...loadEnv('', process.cwd(), ''), ...process.env };

/**
 * Módulo virtual `virtual:menu-data`: el menú se obtiene una sola vez por build
 * (Supabase o menu.json) y se incrusta en las páginas e islas que lo importan.
 */
function menuData(): Plugin {
  const id = 'virtual:menu-data';
  const resolved = `\0${id}`;
  let source: Promise<string> | undefined;
  return {
    name: 'borguir:menu-data',
    resolveId: (request) => (request === id ? resolved : undefined),
    load(moduleId) {
      if (moduleId !== resolved) return undefined;
      source ??= loadMenuData(env).then((data) => `export default ${JSON.stringify(data)};`);
      return source;
    },
  };
}

export default defineConfig({
  // Netlify expone la URL pública del sitio en `URL` durante el build.
  site: env.URL ?? 'http://localhost:4321',
  integrations: [preact(), sitemap({ filter: (page) => !page.includes('/admin') })],
  vite: {
    plugins: [tailwindcss(), menuData()],
  },
});
