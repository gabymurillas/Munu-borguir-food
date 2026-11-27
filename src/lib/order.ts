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

export interface CustomerDetails {
  name: string;
  fulfillment: Fulfillment;
  address: string;
  payment: PaymentMethod;
}

export type OrderErrors = Partial<Record<'name' | 'address' | 'lines', string>>;

export function validateOrder(lines: PricedLine[], customer: CustomerDetails): OrderErrors {
  const errors: OrderErrors = {};
  if (lines.length === 0) errors.lines = 'Tu pedido está vacío.';
  if (customer.name.trim().length < 2) errors.name = 'Escribe tu nombre.';
  if (customer.fulfillment === 'delivery' && customer.address.trim().length < 5) {
    errors.address = 'Indica una dirección o punto de referencia.';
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

  const delivery =
    customer.fulfillment === 'delivery'
      ? `*Entrega:* Delivery\n*Dirección:* ${customer.address.trim()}`
      : '*Entrega:* Retiro en el local';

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
    delivery,
    `*Pago:* ${PAYMENT_LABELS[customer.payment]}`,
  ].join('\n');
}

export const whatsappUrl = (phone: string, message: string): string =>
  `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
