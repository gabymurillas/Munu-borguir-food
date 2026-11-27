/**
 * POST /api/publish — regenera el sitio después de que un admin guarda cambios.
 *
 * El navegador nunca conoce la URL del build hook (si se filtrara, cualquiera podría lanzar
 * builds). Esta función verifica el token del usuario contra Supabase, confirma que es admin
 * (RLS de public.admins: cada usuario solo ve su propia fila) y recién entonces llama al hook.
 *
 * Variables de entorno (Netlify → Site configuration → Environment variables):
 *   PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, NETLIFY_BUILD_HOOK_URL
 */

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

export default async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return json(405, { error: 'Método no permitido.' });

  const supabaseUrl = process.env.PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
  const anonKey = process.env.PUBLIC_SUPABASE_ANON_KEY;
  const buildHook = process.env.NETLIFY_BUILD_HOOK_URL;
  if (!supabaseUrl || !anonKey || !buildHook) {
    console.error('[publish] faltan variables de entorno');
    return json(500, { error: 'El servidor no está configurado para publicar.' });
  }

  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return json(401, { error: 'Inicia sesión para publicar.' });

  const asUser = { apikey: anonKey, Authorization: `Bearer ${token}` };

  const admins = await fetch(`${supabaseUrl}/rest/v1/admins?select=user_id&limit=1`, {
    headers: asUser,
  });
  if (admins.status === 401)
    return json(401, { error: 'Tu sesión expiró. Vuelve a iniciar sesión.' });
  if (!admins.ok) return json(502, { error: 'No se pudo verificar tu cuenta.' });
  if (((await admins.json()) as unknown[]).length === 0) {
    return json(403, { error: 'Tu cuenta no tiene permiso para publicar.' });
  }

  const hook = await fetch(buildHook, { method: 'POST', body: '{}' });
  if (!hook.ok) {
    console.error('[publish] el build hook respondió', hook.status);
    return json(502, { error: 'Netlify no aceptó la publicación. Intenta de nuevo.' });
  }

  // Registro para el indicador "Publicado hace X min" (con el token del admin: RLS lo permite).
  await fetch(`${supabaseUrl}/rest/v1/publish_events`, {
    method: 'POST',
    headers: { ...asUser, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: '{}',
  }).catch((error: unknown) => console.warn('[publish] no se registró el evento', error));

  return json(202, { ok: true });
};

export const config = { path: '/api/publish' };
