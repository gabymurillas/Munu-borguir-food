import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { assertValidBusiness, type Business } from '@/lib/business/schema';
import { fetchBusinessFromSupabase, fetchMenuFromSupabase } from './remote';
import { assertValidMenu, type MenuInput } from './schema';

export interface MenuSourceEnv {
  PUBLIC_SUPABASE_URL?: string;
  PUBLIC_SUPABASE_ANON_KEY?: string;
  /** Netlify define NETLIFY=true en sus builds. */
  NETLIFY?: string;
}

export interface SiteData {
  menu: MenuInput;
  business: Business;
}

// Ruta desde la raíz del proyecto: este módulo se ejecuta desde la config de Astro.
const readLocal = async (file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), 'src/data', file), 'utf8'));

/**
 * Obtiene el menú y los datos del negocio para el build:
 * - Con credenciales de Supabase → la base de datos (lo que edita el panel /admin).
 * - Sin credenciales, en local → src/data/*.json (datos de ejemplo para desarrollar).
 * - Sin credenciales, en Netlify → error: nunca se publica un menú desactualizado en silencio.
 *
 * Siempre valida el resultado: un dato inválido detiene el build con un mensaje claro.
 */
export async function loadSiteData(env: MenuSourceEnv): Promise<SiteData> {
  const { PUBLIC_SUPABASE_URL: url, PUBLIC_SUPABASE_ANON_KEY: key } = env;

  let menu: unknown;
  let business: unknown;
  if (url && key) {
    [menu, business] = await Promise.all([
      fetchMenuFromSupabase(url, key),
      fetchBusinessFromSupabase(url, key),
    ]);
    console.info('[menú] cargado desde Supabase');
  } else if (env.NETLIFY === 'true') {
    throw new Error(
      'Faltan PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY en las variables de entorno de Netlify.',
    );
  } else {
    [menu, business] = await Promise.all([readLocal('menu.json'), readLocal('business.json')]);
    console.warn('[menú] sin credenciales de Supabase: usando src/data/*.json (solo desarrollo)');
  }

  assertValidMenu(menu);
  assertValidBusiness(business);
  return { menu, business };
}
