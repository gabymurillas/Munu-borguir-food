import { atom } from 'nanostores';
import { persistentMap } from '@nanostores/persistent';
import { isPaymentMethod } from '@/lib/order';
import type { Fulfillment, GeoPoint, PaymentMethod } from '@/lib/order';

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

/**
 * Ubicación compartida para el delivery. A propósito NO se guarda entre visitas: el cliente
 * puede pedir desde otro lugar la próxima vez, y una ubicación vieja mandaría al repartidor mal.
 */
export const $location = atom<GeoPoint | null>(null);
