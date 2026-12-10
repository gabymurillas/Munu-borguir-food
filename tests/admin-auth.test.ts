import { describe, expect, it } from 'vitest';
import {
  createSessionToken,
  hashPassword,
  readCookie,
  verifyPassword,
  verifySessionToken,
} from '../netlify/lib/auth';

const SECRET = 'x'.repeat(64);

describe('contraseña del admin', () => {
  const stored = hashPassword('clave-de-prueba-123');

  it('acepta la contraseña correcta', () => {
    expect(verifyPassword('clave-de-prueba-123', stored)).toBe(true);
  });

  it('rechaza otra contraseña o un hash mal formado', () => {
    expect(verifyPassword('clave-de-prueba-124', stored)).toBe(false);
    expect(verifyPassword('clave-de-prueba-123', 'texto-plano')).toBe(false);
    expect(verifyPassword('clave-de-prueba-123', 'scrypt:00:11')).toBe(false);
  });
});

describe('sesión del admin', () => {
  it('valida un token propio y vigente', () => {
    expect(verifySessionToken(createSessionToken(SECRET), SECRET)).toBe(true);
  });

  it('rechaza tokens vencidos, alterados o firmados con otro secreto', () => {
    const now = Date.now();
    const token = createSessionToken(SECRET, now);
    expect(verifySessionToken(token, SECRET, now + 8 * 24 * 3600 * 1000)).toBe(false);
    expect(verifySessionToken(token, 'y'.repeat(64))).toBe(false);
    const [, sig] = token.split('.');
    expect(verifySessionToken(`${now + 999_999_999_999}.${sig}`, SECRET)).toBe(false);
    expect(verifySessionToken(undefined, SECRET)).toBe(false);
    expect(verifySessionToken('basura', SECRET)).toBe(false);
  });

  it('lee la cookie de sesión', () => {
    expect(readCookie('a=1; bf_admin=abc.def; b=2', 'bf_admin')).toBe('abc.def');
    expect(readCookie(null, 'bf_admin')).toBeUndefined();
  });
});
