import { useStore } from '@nanostores/preact';
import { atom } from 'nanostores';
import { useEffect } from 'preact/hooks';
import UiIcon from '@/components/icons/UiIcon';
import { APPROXIMATE_ACCURACY_M, mapsUrl, type GeoPoint } from '@/lib/order';
import { $location } from '@/stores/customer';

/**
 * Ubicación del teléfono para el delivery, en versión discreta: un enlace junto al campo de
 * dirección (`LocationLink`) y una línea de estado debajo (`LocationStatus`). El permiso se pide
 * solo al tocar el enlace; si el cliente ya lo había dado en otra visita, se toma sola.
 */

/** Precisión con la que dejamos de buscar: suficiente para encontrar la casa. */
const GOOD_ACCURACY_M = 30;
/** Tiempo máximo refinando la posición antes de quedarnos con la mejor lectura. */
const MAX_WAIT_MS = 12_000;

type Status =
  { kind: 'idle' } | { kind: 'locating'; best?: GeoPoint } | { kind: 'error'; message: string };

const ERROR_MESSAGES: Record<number, string> = {
  1: 'No diste permiso de ubicación. Puedes activarlo en los ajustes del navegador o escribir tu dirección.',
  2: 'No pudimos obtener tu ubicación. Activa el GPS e intenta de nuevo.',
  3: 'La ubicación tardó demasiado. Intenta de nuevo con el GPS activado.',
};

const $status = atom<Status>({ kind: 'idle' });
let stop: (() => void) | undefined;

const canGeolocate = () =>
  typeof navigator !== 'undefined' && 'geolocation' in navigator && window.isSecureContext;

function locate() {
  if (!canGeolocate()) return;
  stop?.();
  $status.set({ kind: 'locating' });

  let best: GeoPoint | undefined;
  const fail = (message: string) => {
    stop?.();
    $status.set({ kind: 'error', message });
  };
  const finish = () => {
    stop?.();
    if (best) {
      $location.set(best);
      $status.set({ kind: 'idle' });
    }
  };

  const watchId = navigator.geolocation.watchPosition(
    ({ coords }) => {
      const reading = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
      if (!best || reading.accuracy < best.accuracy) best = reading;
      if (best.accuracy <= GOOD_ACCURACY_M) finish();
      else $status.set({ kind: 'locating', best });
    },
    (error) => (best ? finish() : fail(ERROR_MESSAGES[error.code] ?? ERROR_MESSAGES[2]!)),
    { enableHighAccuracy: true, timeout: MAX_WAIT_MS, maximumAge: 30_000 },
  );
  const timer = window.setTimeout(
    () => (best ? finish() : fail(ERROR_MESSAGES[3]!)),
    MAX_WAIT_MS + 1_000,
  );

  stop = () => {
    navigator.geolocation.clearWatch(watchId);
    window.clearTimeout(timer);
    stop = undefined;
  };
}

const linkClass =
  '-my-2 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink disabled:no-underline disabled:opacity-70';

/** Enlace "Usar mi ubicación" para poner al lado de la etiqueta del campo de dirección. */
export function LocationLink() {
  const location = useStore($location);
  const status = useStore($status);

  // Cliente que ya dio permiso antes: tomar la ubicación sin que tenga que tocar nada.
  useEffect(() => {
    if (!canGeolocate() || $location.get() || !navigator.permissions) return;
    let cancelled = false;
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((permission) => {
        if (!cancelled && permission.state === 'granted') locate();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  if (!canGeolocate() || location) return null;
  const locating = status.kind === 'locating';

  return (
    <button type="button" onClick={locate} disabled={locating} class={linkClass}>
      <UiIcon name="locate" size={16} class={locating ? 'animate-spin' : undefined} />
      {locating ? 'Buscando…' : 'Usar mi ubicación'}
    </button>
  );
}

/** Línea pequeña bajo el campo: ubicación agregada, buscando o el error. */
export function LocationStatus() {
  const location = useStore($location);
  const status = useStore($status);

  if (status.kind === 'error') {
    return (
      <p role="alert" class="text-xs font-semibold text-danger">
        {status.message}
      </p>
    );
  }
  if (status.kind === 'locating' && status.best && !location) {
    return (
      <p aria-live="polite" class="text-xs text-ink-muted">
        Mejorando la precisión… ±{Math.round(status.best.accuracy)} m
      </p>
    );
  }
  if (!location) return null;

  const approximate = location.accuracy > APPROXIMATE_ACCURACY_M;
  return (
    <p aria-live="polite" class="flex flex-wrap items-center gap-x-3 text-xs text-ink-muted">
      <span class="flex items-center gap-1 font-semibold text-success">
        <UiIcon name="check" size={14} /> Ubicación agregada
      </span>
      <span>
        {approximate
          ? `aproximada (±${Math.round(location.accuracy)} m), agrega una referencia`
          : `±${Math.round(location.accuracy)} m`}
      </span>
      <a
        href={mapsUrl(location)}
        target="_blank"
        rel="noopener noreferrer"
        class="-my-3 inline-flex min-h-11 items-center font-bold text-ink underline decoration-ink/30 underline-offset-4"
      >
        Ver en el mapa
      </a>
      <button
        type="button"
        onClick={() => $location.set(null)}
        class="-my-3 min-h-11 font-bold text-ink-muted underline decoration-ink/30 underline-offset-4"
      >
        Quitar
      </button>
    </p>
  );
}
