import { atom } from 'nanostores';
import { lastPublishedAt, publishSite } from './api';

export type PublishState =
  | { status: 'idle'; lastAt: Date | null }
  | { status: 'publishing'; lastAt: Date | null }
  | { status: 'error'; lastAt: Date | null; message: string };

export const $publish = atom<PublishState>({ status: 'idle', lastAt: null });

export interface Toast {
  id: number;
  kind: 'success' | 'error';
  message: string;
}
export const $toast = atom<Toast | null>(null);

let toastId = 0;
export function showToast(kind: Toast['kind'], message: string): void {
  const toast = { id: ++toastId, kind, message };
  $toast.set(toast);
  window.setTimeout(
    () => {
      if ($toast.get()?.id === toast.id) $toast.set(null);
    },
    kind === 'error' ? 6000 : 3500,
  );
}

export async function refreshPublishInfo(): Promise<void> {
  try {
    const lastAt = await lastPublishedAt();
    const current = $publish.get();
    if (current.status !== 'publishing') $publish.set({ status: 'idle', lastAt });
  } catch {
    // Solo informativo: si falla, el indicador queda sin fecha.
  }
}

/**
 * Guarda en Supabase y luego regenera el sitio. Si el guardado falla no se publica nada;
 * si falla solo la publicación, los datos quedan guardados y se avisa para reintentar.
 */
export async function saveAndPublish(save: () => Promise<void>): Promise<boolean> {
  const lastAt = $publish.get().lastAt;
  try {
    await save();
  } catch (error) {
    showToast('error', error instanceof Error ? error.message : 'No se pudo guardar.');
    return false;
  }

  $publish.set({ status: 'publishing', lastAt });
  try {
    await publishSite();
    $publish.set({ status: 'idle', lastAt: new Date() });
    showToast('success', 'Guardado. El menú se actualiza en 1–2 minutos.');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No se pudo publicar.';
    $publish.set({ status: 'error', lastAt, message });
    showToast('error', `Cambios guardados, pero no se publicaron: ${message}`);
  }
  return true;
}

export async function retryPublish(): Promise<void> {
  await saveAndPublish(async () => {});
}
