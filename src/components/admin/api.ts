import type { MenuInput } from '@/lib/menu/schema';

/** Cliente de la API del panel (`netlify/functions/admin.ts`). La sesión va en una cookie HttpOnly. */

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details: string[] = [],
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/admin/${path}`, {
      ...init,
      credentials: 'same-origin',
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
    });
  } catch {
    throw new ApiError('Sin conexión. Revisa tu internet e intenta de nuevo.', 0);
  }
  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    details?: string[];
  };
  if (!response.ok) {
    const fallback =
      response.status === 404
        ? 'El panel no está disponible en este servidor.'
        : 'Algo salió mal. Intenta de nuevo.';
    throw new ApiError(data.error ?? fallback, response.status, data.details);
  }
  return data as T;
}

export interface PendingImage {
  /** Ruta pública, ej. `/images/productos/mc-borguir-lx2.webp`. */
  path: string;
  dataUrl: string;
}

export const api = {
  session: () => request<{ name: string }>('session'),
  login: (password: string) =>
    request<{ name: string }>('login', { method: 'POST', body: JSON.stringify({ password }) }),
  logout: () => request<{ ok: true }>('logout', { method: 'POST', body: '{}' }),
  loadMenu: () => request<{ menu: MenuInput; version: string }>('menu'),
  publish: (menu: MenuInput, version: string, images: PendingImage[]) =>
    request<{ version: string }>('menu', {
      method: 'PUT',
      body: JSON.stringify({
        menu,
        version,
        images: images.map((img) => ({
          path: `public${img.path}`,
          base64: img.dataUrl.slice(img.dataUrl.indexOf(',') + 1),
        })),
      }),
    }),
};
