import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fetchMenuFromSupabase } from './remote';
import { assertValidMenu, type MenuInput } from './schema';

export interface MenuSourceEnv {
  PUBLIC_SUPABASE_URL?: string;
  PUBLIC_SUPABASE_ANON_KEY?: string;
  /** Netlify define NETLIFY=true en sus builds. */
  NETLIFY?: string;
}

/**
 * Obtiene el menú para el build:
 * - Con credenciales de Supabase → la base de datos (lo que edita el panel /admin).
 * - Sin credenciales, en local → src/data/menu.json (datos de ejemplo para desarrollar).
 * - Sin credenciales, en Netlify → error: nunca se publica un menú desactualizado en silencio.
 *
 * Siempre valida el resultado: un dato inválido detiene el build con un mensaje claro.
 */
export async function loadMenuData(env: MenuSourceEnv): Promise<MenuInput> {
  const { PUBLIC_SUPABASE_URL: url, PUBLIC_SUPABASE_ANON_KEY: key } = env;

  let data: unknown;
  if (url && key) {
    data = await fetchMenuFromSupabase(url, key);
    console.info('[menú] cargado desde Supabase');
  } else if (env.NETLIFY === 'true') {
    throw new Error(
      'Faltan PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY en las variables de entorno de Netlify.',
    );
  } else {
    // Ruta desde la raíz del proyecto: este módulo se ejecuta desde la config de Astro.
    data = JSON.parse(await readFile(join(process.cwd(), 'src/data/menu.json'), 'utf8'));
    console.warn(
      '[menú] sin credenciales de Supabase: usando src/data/menu.json (solo desarrollo)',
    );
  }

  assertValidMenu(data);
  return data;
}
