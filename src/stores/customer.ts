import { persistentMap } from '@nanostores/persistent';
import { isPaymentMethod } from '@/lib/order';
import type { Fulfillment, PaymentMethod } from '@/lib/order';

/**
 * Datos del cliente recordados entre visitas para no reescribirlos en cada pedido.
 * Solo viven en el navegador del cliente.
 */
export type CustomerStore = {
  name: string;
  address: string;
  fulfillment: Fulfillment;
  payment: PaymentMethod;
};

export const $customer = persistentMap<CustomerStore>('bf:customer:', {
  name: '',
  address: '',
  fulfillment: 'delivery',
  payment: 'pago-movil',
});

// localStorage puede traer valores de versiones anteriores (ej. un método de pago retirado).
const stored = $customer.get();
if (!isPaymentMethod(stored.payment)) $customer.setKey('payment', 'pago-movil');
if (stored.fulfillment !== 'delivery' && stored.fulfillment !== 'pickup') {
  $customer.setKey('fulfillment', 'delivery');
}
