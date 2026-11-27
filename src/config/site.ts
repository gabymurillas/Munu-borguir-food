/**
 * Datos fijos del sitio. Horario, dirección, WhatsApp y Pago Móvil los edita el dueño en
 * /admin: ver src/config/business.ts.
 */
export const site = {
  name: 'Borguir Food',
  shortName: 'Borguir',
  tagline: '¡Las más brutales de la zona!',
  description:
    'Menú de Borguir Food en San Juan de los Morros: hamburguesas, perros, terneritos y combos. Arma tu pedido y envíalo por WhatsApp.',
  since: 2025,
  locale: 'es-VE',
  timeZone: 'America/Caracas',
  country: 'VE',

  exchangeRate: {
    endpoint: 'https://ve.dolarapi.com/v1/dolares/oficial',
    /** Tiempo que la tasa se reutiliza desde localStorage antes de volver a pedirla. */
    cacheTtlMs: 30 * 60 * 1000,
  },
} as const;
