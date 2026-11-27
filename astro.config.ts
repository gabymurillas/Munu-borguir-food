import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv, type Plugin } from 'vite';
import { loadSiteData, type SiteData } from './src/lib/menu/load';

// .env local + variables del sistema (Netlify las inyecta en process.env).
const env = { ...loadEnv('', process.cwd(), ''), ...process.env };

/**
 * Módulos virtuales `virtual:menu-data` y `virtual:business-data`: los datos se obtienen una
 * sola vez por build (Supabase o src/data/*.json) y se incrustan donde se importan.
 */
function siteData(): Plugin {
  const modules: Record<string, keyof SiteData> = {
    'virtual:menu-data': 'menu',
    'virtual:business-data': 'business',
  };
  let data: Promise<SiteData> | undefined;
  return {
    name: 'borguir:site-data',
    resolveId: (request) => (request in modules ? `\0${request}` : undefined),
    async load(moduleId) {
      const key = modules[moduleId.replace(/^\0/, '')];
      if (!moduleId.startsWith('\0') || !key) return undefined;
      data ??= loadSiteData(env);
      return `export default ${JSON.stringify((await data)[key])};`;
    },
  };
}

export default defineConfig({
  // Netlify expone la URL pública del sitio en `URL` durante el build.
  site: env.URL ?? 'http://localhost:4321',
  integrations: [preact(), sitemap({ filter: (page) => !page.includes('/admin') })],
  vite: {
    plugins: [tailwindcss(), siteData()],
  },
});
