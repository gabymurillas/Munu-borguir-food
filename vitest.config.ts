import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // En tests el menú sale del JSON de ejemplo (en build lo resuelve astro.config.ts).
      'virtual:menu-data': fileURLToPath(new URL('./src/data/menu.json', import.meta.url)),
      'virtual:business-data': fileURLToPath(new URL('./src/data/business.json', import.meta.url)),
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
