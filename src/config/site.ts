/**
 * Datos del negocio. Es la única fuente de verdad para contacto, horario y pagos:
 * los componentes nunca deben repetir estos valores a mano.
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

  address: {
    street: 'Urb. Bella Vista',
    locality: 'San Juan de los Morros',
    region: 'Guárico',
    country: 'VE',
    label: 'Bellavista, San Juan de los Morros · urb. Bella Vista',
  },

  /** Horario diario en hora local (24 h). */
  hours: {
    opens: '18:30',
    closes: '23:00',
    label: '6:30 PM – 11 PM',
  },

  contact: {
    /** Formato internacional sin "+" ni espacios, como lo espera wa.me. */
    whatsapp: '584124406271',
  },

  payments: {
    pagoMovil: {
      bank: 'Banco de Venezuela',
      bankCode: '0102',
      phone: '04243344673',
      idNumber: '8997068',
    },
  },

  exchangeRate: {
    endpoint: 'https://ve.dolarapi.com/v1/dolares/oficial',
    /** Tiempo que la tasa se reutiliza desde localStorage antes de volver a pedirla. */
    cacheTtlMs: 30 * 60 * 1000,
  },
} as const;

export type Site = typeof site;
