import { menuSchema } from '../../src/lib/menu/schema';
import {
  SESSION_COOKIE,
  cleanStoredHash,
  clearedSessionCookie,
  createSessionToken,
  hashFingerprint,
  readCookie,
  sessionCookie,
  verifyPassword,
  verifySessionToken,
} from '../lib/auth';
import {
  ConflictError,
  StorageError,
  getStorage,
  githubConfig,
  type NewFile,
} from '../lib/storage';

/**
 * API del panel /admin (función de Netlify en /api/admin/*).
 *
 *   POST /api/admin/login    { password }            → abre sesión (cookie HttpOnly)
 *   POST /api/admin/logout                           → cierra sesión
 *   GET  /api/admin/session                          → { name } o 401
 *   GET  /api/admin/menu                             → { menu, version }
 *   PUT  /api/admin/menu     { menu, version, images } → publica (commit en GitHub)
 *   GET  /api/admin/diag                             → formato y huella del hash (sin secretos)
 *
 * Variables de entorno (Netlify → Site configuration → Environment variables):
 *   ADMIN_PASSWORD_HASH  generada con `npm run admin:hash`
 *   ADMIN_SESSION_SECRET texto aleatorio largo (firma las sesiones)
 *   ADMIN_NAME           nombre del saludo (ej. Alex)
 *   GITHUB_TOKEN         token fine-grained con "Contents: read and write" SOLO en este repo
 *   GITHUB_REPO          usuario/repositorio
 *   GITHUB_BRANCH        rama que publica Netlify (por defecto main)
 */

const IMAGE_PATH = /^public\/images\/productos\/[a-z0-9-]+\.(webp|jpg)$/;
const MAX_IMAGES = 12;
const MAX_IMAGE_BASE64 = 700_000; // ~500 KB por foto (el panel las reduce a ~100 KB)
const FAILED_LOGIN_DELAY_MS = 800;

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });

const error = (message: string, status: number) => json({ error: message }, status);

const env = (name: string) => process.env[name];

function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // GET del mismo sitio o herramientas sin Origin
  return origin === new URL(req.url).origin;
}

async function readJson(req: Request): Promise<Record<string, unknown> | undefined> {
  if (!req.headers.get('content-type')?.includes('application/json')) return undefined;
  try {
    const body: unknown = await req.json();
    return typeof body === 'object' && body !== null
      ? (body as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

export default async (req: Request): Promise<Response> => {
  const secret = env('ADMIN_SESSION_SECRET');
  const passwordHash = env('ADMIN_PASSWORD_HASH');
  if (!secret || secret.length < 32 || !passwordHash) {
    return error('El panel no está configurado (faltan variables de entorno).', 503);
  }

  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api\/admin\/?/, '');
  const secure = url.protocol === 'https:';

  // Diagnóstico sin datos sensibles: compara la huella con `npm run admin:hash -- --check`.
  if (route === 'diag' && req.method === 'GET') {
    const valid = /^scrypt:[0-9a-f]{32}:[0-9a-f]{64}$/.test(cleanStoredHash(passwordHash));
    const github = githubConfig(process.env);
    const tokenKind = !github.token
      ? 'falta'
      : /^github_pat_\w{20,}$/.test(github.token)
        ? 'fine-grained'
        : /^gh[pousr]_\w{20,}$/.test(github.token)
          ? 'clásico'
          : 'formato no reconocido';
    return json({
      hash: valid ? 'ok' : 'formato inválido',
      huella: hashFingerprint(passwordHash),
      github: { token: tokenKind, repo: github.repo || 'falta', rama: github.branch },
    });
  }

  // Las peticiones que cambian algo deben venir del propio sitio.
  if (req.method !== 'GET' && !isSameOrigin(req)) return error('Origen no permitido.', 403);

  if (route === 'login' && req.method === 'POST') {
    const body = await readJson(req);
    const password = typeof body?.password === 'string' ? body.password : '';
    // El teclado del teléfono a veces añade un espacio al final; admin:hash no permite espacios en los extremos.
    const ok =
      verifyPassword(password, passwordHash) ||
      (password.trim() !== password && verifyPassword(password.trim(), passwordHash));
    if (!password || password.length > 200 || !ok) {
      await new Promise((r) => setTimeout(r, FAILED_LOGIN_DELAY_MS));
      return error('Contraseña incorrecta.', 401);
    }
    return json({ name: env('ADMIN_NAME') || 'Admin' }, 200, {
      'Set-Cookie': sessionCookie(createSessionToken(secret), secure),
    });
  }

  if (route === 'logout' && req.method === 'POST') {
    return json({ ok: true }, 200, { 'Set-Cookie': clearedSessionCookie(secure) });
  }

  // Todo lo demás requiere sesión.
  const token = readCookie(req.headers.get('cookie'), SESSION_COOKIE);
  if (!verifySessionToken(token, secret)) return error('Sesión vencida.', 401);

  if (route === 'session' && req.method === 'GET') {
    return json({ name: env('ADMIN_NAME') || 'Admin' });
  }

  if (route === 'menu') {
    try {
      const storage = getStorage(process.env);

      if (req.method === 'GET') return json(await storage.read());

      if (req.method === 'PUT') {
        const body = await readJson(req);
        if (!body || typeof body.version !== 'string') return error('Petición inválida.', 400);

        const parsed = menuSchema.safeParse(body.menu);
        if (!parsed.success) {
          const details = parsed.error.issues
            .slice(0, 5)
            .map((i) => `${i.path.join('.')}: ${i.message}`);
          return json({ error: 'El menú tiene errores.', details }, 422);
        }

        const images = Array.isArray(body.images) ? body.images : [];
        if (images.length > MAX_IMAGES) return error(`Máximo ${MAX_IMAGES} fotos por vez.`, 413);
        const files: NewFile[] = [];
        for (const image of images as unknown[]) {
          const { path, base64 } = (image ?? {}) as Record<string, unknown>;
          if (typeof path !== 'string' || !IMAGE_PATH.test(path)) {
            return error('Ruta de foto inválida.', 400);
          }
          if (typeof base64 !== 'string' || base64.length > MAX_IMAGE_BASE64) {
            return error('Una foto es demasiado grande.', 413);
          }
          files.push({ path, base64 });
        }

        const menuJson = `${JSON.stringify(parsed.data, null, 2)}\n`;
        await storage.write(menuJson, files, body.version, 'menu: cambios desde el panel admin');
        return json({ ok: true, version: (await storage.read()).version });
      }
    } catch (err) {
      if (err instanceof ConflictError) {
        return error(
          'El menú cambió desde que lo abriste. Recarga para ver la última versión.',
          409,
        );
      }
      console.error(err);
      if (err instanceof StorageError) return error(err.message, 502);
      return error(
        req.method === 'GET'
          ? 'No se pudo leer el menú. Intenta de nuevo en un momento.'
          : 'No se pudo guardar. Intenta de nuevo en un momento.',
        502,
      );
    }
  }

  return error('No encontrado.', 404);
};

export const config = { path: '/api/admin/*' };
