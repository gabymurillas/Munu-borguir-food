/** Normaliza texto para búsquedas: minúsculas y sin acentos ("Clásica" → "clasica"). */
export const normalizeText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
