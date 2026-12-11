import { formatUsd, formatVes, usdCentsToVes } from '@/lib/money';
import type { PricedLine } from '@/lib/cart';

export type Fulfillment = 'delivery' | 'pickup';
export type PaymentMethod = 'pago-movil' | 'efectivo-usd';

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  'pago-movil': 'Pago Móvil',
  'efectivo-usd': 'Efectivo (USD)',
};

export const isPaymentMethod = (value: string): value is PaymentMethod =>
  Object.hasOwn(PAYMENT_LABELS, value);

/** Ubicación compartida desde el teléfono (Geolocation API). `accuracy` en metros. */
export interface GeoPoint {
  lat: number;
  lng: number;
  accuracy: number;
}

/** A partir de esta precisión se avisa que la ubicación es aproximada. */
export const APPROXIMATE_ACCURACY_M = 100;

export interface CustomerDetails {
  name: string;
  fulfillment: Fulfillment;
  /** Dirección escrita o punto de referencia. Opcional si hay `location`. */
  address: string;
  payment: PaymentMethod;
  location?: GeoPoint | null;
}

/**
 * Enlace universal de Google Maps: en iPhone y Android abre la app de mapas (o la web si no está
 * instalada) con el pin puesto. Documentado en developers.google.com/maps/documentation/urls.
 */
export const mapsUrl = ({ lat, lng }: GeoPoint): string =>
  `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;

export type OrderErrors = Partial<Record<'name' | 'address' | 'lines', string>>;

export function validateOrder(lines: PricedLine[], customer: CustomerDetails): OrderErrors {
  const errors: OrderErrors = {};
  if (lines.length === 0) errors.lines = 'Tu pedido está vacío.';
  if (customer.name.trim().length < 2) errors.name = 'Escribe tu nombre.';
  if (
    customer.fulfillment === 'delivery' &&
    !customer.location &&
    customer.address.trim().length < 5
  ) {
    errors.address = 'Comparte tu ubicación o escribe una dirección o punto de referencia.';
  }
  return errors;
}

/** Texto del pedido para WhatsApp (usa *negritas* del formato de WhatsApp). */
export function buildOrderMessage(
  lines: PricedLine[],
  customer: CustomerDetails,
  rate: number | null,
): string {
  const total = lines.reduce((sum, line) => sum + line.totalCents, 0);

  const items = lines.map((line) => {
    const variant = line.variantLabel ? ` (${line.variantLabel})` : '';
    const extras = line.toppings.length
      ? `\n   + ${line.toppings.map((t) => t.name).join(', ')}`
      : '';
    const note = line.note ? `\n   Nota: ${line.note}` : '';
    return `• *${line.quantity}×* ${line.product.name}${variant} — ${formatUsd(line.totalCents)}${extras}${note}`;
  });

  const delivery: string[] = [];
  if (customer.fulfillment === 'pickup') {
    delivery.push('*Entrega:* Retiro en el local');
  } else {
    delivery.push('*Entrega:* Delivery');
    const address = customer.address.trim();
    const { location } = customer;
    if (address) delivery.push(`*${location ? 'Referencia' : 'Dirección'}:* ${address}`);
    if (location) {
      const approx =
        location.accuracy > APPROXIMATE_ACCURACY_M
          ? ` (aprox. ±${Math.round(location.accuracy)} m)`
          : '';
      // El enlace va solo en su línea: WhatsApp lo vuelve tocable y le pone vista previa del mapa.
      delivery.push(`📍 *Ubicación${approx}* (toca para abrir el mapa):`, mapsUrl(location));
    }
  }

  const totalLine = rate
    ? `*Total:* ${formatUsd(total)} (≈ ${formatVes(usdCentsToVes(total, rate))} · tasa BCV ${rate.toFixed(2)})`
    : `*Total:* ${formatUsd(total)}`;

  return [
    '¡Hola, Borguir Food! Quiero hacer este pedido:',
    '',
    ...items,
    '',
    totalLine,
    '',
    `*Nombre:* ${customer.name.trim()}`,
    ...delivery,
    `*Pago:* ${PAYMENT_LABELS[customer.payment]}`,
  ].join('\n');
}

export const whatsappUrl = (phone: string, message: string): string =>
  `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
