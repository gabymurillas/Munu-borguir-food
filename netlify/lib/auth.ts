import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Autenticación del panel /admin. Corre SOLO en funciones de Netlify (servidor): la contraseña
 * y el secreto de sesión nunca llegan al navegador.
 *
 * - Contraseña: hash scrypt guardado en la variable ADMIN_PASSWORD_HASH
 *   (`scrypt:<sal hex>:<hash hex>`), generado con `npm run admin:hash`.
 * - Sesión: cookie HttpOnly con `<expira>.<firma HMAC>`. No guarda nada en el servidor.
 */

export const SESSION_COOKIE = 'bf_admin';
export const SESSION_DAYS = 7;

const KEY_LENGTH = 32;

export function hashPassword(password: string, salt = randomBytes(16)): string {
  const hash = scryptSync(password.normalize('NFKC'), salt, KEY_LENGTH);
  return `scrypt:${salt.toString('hex')}:${hash.toString('hex')}`;
}

/** Tolera errores típicos al pegar en Netlify: "ADMIN_PASSWORD_HASH=" delante, comillas, espacios. */
export function cleanStoredHash(stored: string): string {
  return stored
    .trim()
    .replace(/^ADMIN_PASSWORD_HASH\s*=\s*/, '')
    .replace(/^["']|["']$/g, '')
    .trim();
}

/**
 * Huella corta del hash guardado, para comprobar que Netlify usa el valor esperado
 * (la muestra /api/admin/diag y `npm run admin:hash -- --check`). No revela la contraseña ni el hash.
 */
export function hashFingerprint(stored: string): string {
  return createHash('sha256').update(cleanStoredHash(stored)).digest('hex').slice(0, 8);
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = cleanStoredHash(stored).split(':');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  if (expected.length !== KEY_LENGTH) return false;
  const actual = scryptSync(password.normalize('NFKC'), Buffer.from(saltHex, 'hex'), KEY_LENGTH);
  return timingSafeEqual(actual, expected);
}

const sign = (payload: string, secret: string) =>
  createHmac('sha256', secret).update(`admin.${payload}`).digest('hex');

export function createSessionToken(secret: string, now = Date.now()): string {
  const expires = now + SESSION_DAYS * 24 * 60 * 60 * 1000;
  return `${expires}.${sign(String(expires), secret)}`;
}

export function verifySessionToken(token: string | undefined, secret: string, now = Date.now()) {
  if (!token) return false;
  const [expires, signature] = token.split('.');
  if (!expires || !signature || !/^\d+$/.test(expires)) return false;
  if (Number(expires) < now) return false;
  const expected = Buffer.from(sign(expires, secret), 'hex');
  const actual = Buffer.from(signature, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

export function sessionCookie(token: string, secure: boolean): string {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  return `${SESSION_COOKIE}=${token}; Path=/api/admin; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;
}

export function clearedSessionCookie(secure: boolean): string {
  return `${SESSION_COOKIE}=; Path=/api/admin; Max-Age=0; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;
}
