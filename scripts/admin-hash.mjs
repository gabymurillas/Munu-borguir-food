// Genera ADMIN_PASSWORD_HASH y ADMIN_SESSION_SECRET para Netlify, o comprueba un hash.
//
//   npm run admin:hash            → pide la contraseña (oculta, dos veces) y imprime las variables
//   npm run admin:hash -- --check → pide el hash copiado de Netlify y una contraseña, y dice si coinciden
//
// La contraseña se escribe en el teclado, no en el comando: así PowerShell/cmd no alteran
// caracteres como $ ^ % & ! ñ, y no queda guardada en el historial de la terminal.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { createInterface } from 'node:readline';

const KEY_LENGTH = 32;
const MIN_LENGTH = 10;

/** Lee una línea de la terminal. Con `hidden`, no muestra lo que se escribe. */
function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (text) => {
        // Solo deja pasar la pregunta y el salto de línea final, nunca lo tecleado.
        if (text.includes(question) || text === '\r\n' || text === '\n') rl.output.write(text);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer);
    });
  });
}

/** Acepta el valor tal como se haya pegado: con "ADMIN_PASSWORD_HASH=", comillas o espacios. */
function cleanHash(value) {
  return value
    .trim()
    .replace(/^ADMIN_PASSWORD_HASH\s*=\s*/, '')
    .replace(/^["']|["']$/g, '')
    .trim();
}

function matches(password, stored) {
  const [scheme, saltHex, hashHex] = cleanHash(stored).split(':');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return undefined;
  const expected = Buffer.from(hashHex, 'hex');
  if (expected.length !== KEY_LENGTH) return undefined;
  const actual = scryptSync(password.normalize('NFKC'), Buffer.from(saltHex, 'hex'), KEY_LENGTH);
  return timingSafeEqual(actual, expected);
}

if (!process.stdin.isTTY) {
  console.error('Ejecuta este comando en una terminal interactiva (no con tuberías).');
  process.exit(1);
}

if (process.argv.includes('--check')) {
  const stored = await ask('Pega el valor de ADMIN_PASSWORD_HASH (de Netlify): ');
  const password = await ask('Contraseña a comprobar (no se verá): ', { hidden: true });
  const result = matches(password, stored);
  if (result === undefined) {
    console.error(
      '\n✗ Ese valor no tiene el formato scrypt:<sal>:<hash>. Revisa lo que pegaste en Netlify.\n',
    );
    process.exit(1);
  }
  console.log(
    result
      ? '\n✓ Coinciden: esa contraseña abre el panel con ese hash.\n'
      : '\n✗ NO coinciden: genera un hash nuevo con "npm run admin:hash" y reemplázalo en Netlify.\n',
  );
  const fingerprint = createHash('sha256').update(cleanHash(stored)).digest('hex').slice(0, 8);
  console.log(`Huella de este hash: ${fingerprint}`);
  console.log('Compárala con la que muestra https://<tu-sitio>/api/admin/diag');
  console.log('Si son distintas, el sitio publicado usa otro valor de ADMIN_PASSWORD_HASH.\n');
  process.exit(result ? 0 : 1);
}

if (process.argv.length > 2) {
  console.error(
    'La contraseña ya no se pasa en el comando. Ejecuta solo: npm run admin:hash (te la pedirá).',
  );
  process.exit(1);
}

const password = await ask(
  `Nueva contraseña del panel (mín. ${MIN_LENGTH} caracteres, no se verá): `,
  {
    hidden: true,
  },
);
if (password.length < MIN_LENGTH) {
  console.error(`\n✗ Muy corta: usa al menos ${MIN_LENGTH} caracteres.\n`);
  process.exit(1);
}
if (password !== password.trim()) {
  console.error(
    '\n✗ La contraseña empieza o termina con espacios. Quítalos para evitar confusiones.\n',
  );
  process.exit(1);
}
const repeat = await ask('Repítela: ', { hidden: true });
if (repeat !== password) {
  console.error('\n✗ No son iguales. Vuelve a intentarlo.\n');
  process.exit(1);
}

const salt = randomBytes(16);
const hash = scryptSync(password.normalize('NFKC'), salt, KEY_LENGTH);

console.log(
  '\nEn Netlify (Site configuration → Environment variables), pega SOLO lo que va después del "=":\n',
);
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString('hex')}:${hash.toString('hex')}`);
console.log(`ADMIN_SESSION_SECRET=${randomBytes(32).toString('hex')}`);
console.log(
  '\nLuego: Deploys → Trigger deploy → Deploy site (las variables nuevas no aplican sin redeploy).',
);
console.log('No guardes la contraseña en el código ni la compartas por chat.\n');
