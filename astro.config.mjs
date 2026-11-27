// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Netlify expone la URL pública del sitio en `URL` durante el build.
const site = process.env.URL ?? 'http://localhost:4321';

export default defineConfig({
  site,
  integrations: [preact(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
