import { useStore } from '@nanostores/preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import UiIcon from '@/components/icons/UiIcon';
import { APPROXIMATE_ACCURACY_M, mapsUrl, type GeoPoint } from '@/lib/order';
import { $location } from '@/stores/customer';

/** Precisión con la que dejamos de buscar: suficiente para encontrar la casa. */
const GOOD_ACCURACY_M = 30;
/** Tiempo máximo refinando la posición antes de quedarnos con la mejor lectura. */
const MAX_WAIT_MS = 12_000;

type Status =
  { kind: 'idle' } | { kind: 'locating'; best?: GeoPoint } | { kind: 'error'; message: string };

const ERROR_MESSAGES: Record<number, string> = {
  1: 'No diste permiso de ubicación. Actívalo en los ajustes del navegador (el candado junto a la dirección web) o escribe tu dirección abajo.',
  2: 'No pudimos obtener tu ubicación. Activa el GPS del teléfono e intenta de nuevo.',
  3: 'La ubicación tardó demasiado. Intenta de nuevo con el GPS activado.',
};

const canGeolocate = () =>
  typeof navigator !== 'undefined' && 'geolocation' in navigator && window.isSecureContext;

/**
 * Comparte la ubicación del teléfono para el delivery. El permiso se pide solo cuando el cliente
 * toca el botón (pedirlo al abrir la página suele terminar en rechazo). Si ya lo había dado en
 * otra visita, la ubicación se toma sola.
 */
export default function LocationPicker() {
  const location = useStore($location);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const stopRef = useRef<(() => void) | undefined>(undefined);

  const locate = () => {
    if (!canGeolocate()) return;
    stopRef.current?.();
    setStatus({ kind: 'locating' });

    let best: GeoPoint | undefined;
    const finish = () => {
      stopRef.current?.();
      if (best) {
        $location.set(best);
        setStatus({ kind: 'idle' });
      }
    };

    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const reading = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
        if (!best || reading.accuracy < best.accuracy) best = reading;
        if (best.accuracy <= GOOD_ACCURACY_M) finish();
        else setStatus({ kind: 'locating', best });
      },
      (error) => {
        if (best) return finish(); // ya hay una lectura útil: nos quedamos con ella
        stopRef.current?.();
        setStatus({ kind: 'error', message: ERROR_MESSAGES[error.code] ?? ERROR_MESSAGES[2] });
      },
      { enableHighAccuracy: true, timeout: MAX_WAIT_MS, maximumAge: 30_000 },
    );
    const timer = window.setTimeout(() => {
      if (best) finish();
      else {
        stopRef.current?.();
        setStatus({ kind: 'error', message: ERROR_MESSAGES[3] });
      }
    }, MAX_WAIT_MS + 1_000);

    stopRef.current = () => {
      navigator.geolocation.clearWatch(watchId);
      window.clearTimeout(timer);
      stopRef.current = undefined;
    };
  };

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
      stopRef.current?.();
    };
  }, []);

  if (!canGeolocate()) return null;

  const locating = status.kind === 'locating';

  if (location) {
    const approximate = location.accuracy > APPROXIMATE_ACCURACY_M;
    return (
      <div class="flex flex-col gap-2 rounded-xl border-[1.5px] border-success/40 bg-success/5 p-3">
        <p class="flex items-start gap-2 text-sm font-bold">
          <UiIcon name="pin" class="mt-0.5 shrink-0 text-success" />
          <span class="flex flex-col">
            Ubicación agregada al pedido
            <span class="text-xs font-semibold text-ink-muted">
              {approximate
                ? `Aproximada (±${Math.round(location.accuracy)} m): agrega un punto de referencia.`
                : `Precisión ±${Math.round(location.accuracy)} m`}
            </span>
          </span>
        </p>
        <div class="flex flex-wrap gap-x-4 gap-y-1 pl-7 text-sm font-bold">
          <a
            href={mapsUrl(location)}
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline"
          >
            Ver en el mapa <UiIcon name="external" size={14} />
          </a>
          <button
            type="button"
            onClick={locate}
            disabled={locating}
            class="min-h-11 underline-offset-4 hover:underline disabled:opacity-60"
          >
            {locating ? 'Buscando…' : 'Actualizar'}
          </button>
          <button
            type="button"
            onClick={() => $location.set(null)}
            class="min-h-11 text-ink-muted underline-offset-4 hover:underline"
          >
            Quitar
          </button>
        </div>
        {status.kind === 'error' && (
          <p class="pl-7 text-xs font-semibold text-danger" role="alert">
            {status.message}
          </p>
        )}
      </div>
    );
  }

  return (
    <div class="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={locate}
        disabled={locating}
        aria-describedby="ubicacion-ayuda"
        class="flex h-12 items-center justify-center gap-2 rounded-xl border-[1.5px] border-ink bg-white px-4 text-sm font-bold text-ink transition-transform active:scale-[0.98] disabled:opacity-70"
      >
        <UiIcon name="locate" class={locating ? 'animate-spin' : undefined} />
        {locating ? 'Buscando tu ubicación…' : 'Usar mi ubicación actual'}
      </button>
      <p id="ubicacion-ayuda" class="text-xs text-ink-muted" aria-live="polite">
        {status.kind === 'error' ? (
          <span class="font-semibold text-danger">{status.message}</span>
        ) : locating && status.best ? (
          `Mejorando la precisión… ±${Math.round(status.best.accuracy)} m`
        ) : (
          'Tu teléfono te pedirá permiso. Así el repartidor llega directo.'
        )}
      </p>
    </div>
  );
}
