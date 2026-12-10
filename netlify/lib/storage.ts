import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

/**
 * Dónde vive el menú que edita el panel.
 *
 * - Producción: el repositorio de GitHub. Publicar = un commit con `src/data/menu.json` y las
 *   fotos nuevas; Netlify detecta el commit y vuelve a publicar el sitio (1–2 minutos).
 * - Desarrollo local (`netlify dev` sin GITHUB_TOKEN): los archivos del propio proyecto.
 */

export const MENU_PATH = 'src/data/menu.json';

export interface StoredMenu {
  menu: unknown;
  /** Huella del menu.json leído. Si al publicar ya no coincide, alguien lo cambió antes. */
  version: string;
}

export interface NewFile {
  /** Ruta dentro del repo, ej. `public/images/productos/x.webp`. */
  path: string;
  base64: string;
}

export interface MenuStorage {
  read(): Promise<StoredMenu>;
  /** Guarda o lanza `ConflictError` si el menú cambió desde `version`. */
  write(menuJson: string, files: NewFile[], version: string, message: string): Promise<void>;
}

export class ConflictError extends Error {}

export class StorageError extends Error {}

// --- GitHub -------------------------------------------------------------------------------

/** Mensaje claro (sin secretos) para lo que suele fallar al configurar el token. */
function githubErrorMessage(status: number, repo: string, branch: string): string {
  if (status === 401) {
    return 'GitHub rechazó el token (GITHUB_TOKEN inválido o vencido). Crea uno nuevo y reemplázalo en Netlify.';
  }
  if (status === 403) {
    return `El token no tiene permiso "Contents: Read and write" en ${repo}.`;
  }
  if (status === 404) {
    return `GitHub no encuentra ${repo} (rama ${branch}). Revisa GITHUB_REPO, GITHUB_BRANCH y que el token tenga acceso a ese repositorio.`;
  }
  return `GitHub respondió ${status}. Intenta de nuevo en un momento.`;
}

interface GitHubConfig {
  token: string;
  repo: string;
  branch: string;
}

function githubStorage({ token, repo, branch }: GitHubConfig): MenuStorage {
  const api = async <T>(path: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(`https://api.github.com/repos/${repo}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'menu-admin',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
    if (response.status === 422 || response.status === 409) {
      throw new ConflictError('La rama cambió mientras se publicaba.');
    }
    if (!response.ok) throw new StorageError(githubErrorMessage(response.status, repo, branch));
    return (await response.json()) as T;
  };

  const headSha = async () =>
    (await api<{ object: { sha: string } }>(`/git/ref/heads/${branch}`)).object.sha;

  const readMenuAt = async (ref: string) => {
    const file = await api<{ sha: string; content: string }>(
      `/contents/${MENU_PATH}?ref=${encodeURIComponent(ref)}`,
    );
    return {
      version: file.sha,
      text: Buffer.from(file.content, 'base64').toString('utf8'),
    };
  };

  return {
    async read() {
      const { version, text } = await readMenuAt(await headSha());
      return { menu: JSON.parse(text), version };
    },

    async write(menuJson, files, version, message) {
      const head = await headSha();
      const current = await readMenuAt(head);
      if (current.version !== version) throw new ConflictError('El menú cambió.');

      const commit = await api<{ tree: { sha: string } }>(`/git/commits/${head}`);
      const blobs = await Promise.all(
        [
          { path: MENU_PATH, base64: Buffer.from(menuJson, 'utf8').toString('base64') },
          ...files,
        ].map(async (file) => {
          const blob = await api<{ sha: string }>('/git/blobs', {
            method: 'POST',
            body: JSON.stringify({ content: file.base64, encoding: 'base64' }),
          });
          return { path: file.path, mode: '100644', type: 'blob', sha: blob.sha };
        }),
      );
      const tree = await api<{ sha: string }>('/git/trees', {
        method: 'POST',
        body: JSON.stringify({ base_tree: commit.tree.sha, tree: blobs }),
      });
      const created = await api<{ sha: string }>('/git/commits', {
        method: 'POST',
        body: JSON.stringify({ message, tree: tree.sha, parents: [head] }),
      });
      // Sin `force`: si alguien empujó otro commit entretanto, GitHub lo rechaza (422).
      await api(`/git/refs/heads/${branch}`, {
        method: 'PATCH',
        body: JSON.stringify({ sha: created.sha, force: false }),
      });
    },
  };
}

// --- Archivos locales (solo desarrollo) ---------------------------------------------------

function localStorage(root: string): MenuStorage {
  const hash = (text: string) => createHash('sha1').update(text).digest('hex');
  return {
    async read() {
      const text = await readFile(join(root, MENU_PATH), 'utf8');
      return { menu: JSON.parse(text), version: hash(text) };
    },
    async write(menuJson, files, version) {
      const current = await readFile(join(root, MENU_PATH), 'utf8');
      if (hash(current) !== version) throw new ConflictError('El menú cambió.');
      for (const file of files) {
        const target = join(root, file.path);
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, Buffer.from(file.base64, 'base64'));
      }
      await writeFile(join(root, MENU_PATH), menuJson, 'utf8');
    },
  };
}

/** Tolera valores pegados como `NOMBRE=valor`, entre comillas o con espacios. */
export function cleanEnvValue(name: string, value: string | undefined): string {
  return (value ?? '')
    .trim()
    .replace(new RegExp(`^${name}\\s*=\\s*`), '')
    .replace(/^["']|["']$/g, '')
    .trim();
}

/** Acepta `usuario/repo` o la URL completa del repositorio. */
export function normalizeRepo(value: string): string {
  return value
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
}

export function githubConfig(env: Record<string, string | undefined>) {
  return {
    token: cleanEnvValue('GITHUB_TOKEN', env.GITHUB_TOKEN),
    repo: normalizeRepo(cleanEnvValue('GITHUB_REPO', env.GITHUB_REPO)),
    branch: cleanEnvValue('GITHUB_BRANCH', env.GITHUB_BRANCH) || 'main',
  };
}

export function getStorage(env: Record<string, string | undefined>): MenuStorage {
  const config = githubConfig(env);
  if (config.token && config.repo) return githubStorage(config);
  if (env.NETLIFY_DEV === 'true') return localStorage(process.cwd());
  throw new StorageError('Faltan GITHUB_TOKEN y GITHUB_REPO en las variables de Netlify.');
}
