/**
 * Tasa oficial BCV (Bs por USD) desde ve.dolarapi.com, con caché en localStorage para no
 * pedirla en cada visita y tolerar caídas momentáneas de la API.
 */

export interface ExchangeRate {
  value: number;
  /** ISO 8601 de la última actualización informada por la API. */
  updatedAt: string;
  fetchedAt: number;
}

const STORAGE_KEY = 'bf:bcv-rate';

export function parseRateResponse(data: unknown): Pick<ExchangeRate, 'value' | 'updatedAt'> | null {
  if (typeof data !== 'object' || data === null) return null;
  const { promedio, fechaActualizacion } = data as Record<string, unknown>;
  if (typeof promedio !== 'number' || !Number.isFinite(promedio) || promedio <= 0) return null;
  return {
    value: promedio,
    updatedAt: typeof fechaActualizacion === 'string' ? fechaActualizacion : '',
  };
}

function readCache(): ExchangeRate | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as ExchangeRate;
    return typeof cached.value === 'number' && typeof cached.fetchedAt === 'number' ? cached : null;
  } catch {
    return null;
  }
}

function writeCache(rate: ExchangeRate): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rate));
  } catch {
    // Almacenamiento lleno o bloqueado (modo privado): la tasa sigue en memoria.
  }
}

/**
 * Devuelve la tasa cacheada si es reciente; si no, la pide. Ante un error de red usa la
 * última tasa conocida aunque esté vencida, y solo devuelve null si nunca hubo una.
 */
export async function loadExchangeRate(
  endpoint: string,
  ttlMs: number,
  fetchImpl: typeof fetch = fetch,
): Promise<ExchangeRate | null> {
  const cached = readCache();
  if (cached && Date.now() - cached.fetchedAt < ttlMs) return cached;

  try {
    const response = await fetchImpl(endpoint, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const parsed = parseRateResponse(await response.json());
    if (!parsed) throw new Error('Respuesta de tasa inválida');
    const rate: ExchangeRate = { ...parsed, fetchedAt: Date.now() };
    writeCache(rate);
    return rate;
  } catch (error) {
    console.warn('[tasa BCV] usando último valor conocido:', error);
    return cached;
  }
}
