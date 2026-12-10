// Genera los valores de ADMIN_PASSWORD_HASH y ADMIN_SESSION_SECRET para Netlify.
// Uso: npm run admin:hash -- "la-contraseña"
import { randomBytes, scryptSync } from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error('Uso: npm run admin:hash -- "contraseña de al menos 10 caracteres"');
  process.exit(1);
}

const salt = randomBytes(16);
const hash = scryptSync(password.normalize('NFKC'), salt, 32);

console.log('\nCopia estas variables en Netlify (Site configuration → Environment variables):\n');
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString('hex')}:${hash.toString('hex')}`);
console.log(`ADMIN_SESSION_SECRET=${randomBytes(32).toString('hex')}`);
console.log('\nNo guardes la contraseña en el código ni la compartas por chat.\n');
