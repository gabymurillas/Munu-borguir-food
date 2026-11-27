import { persistentMap } from '@nanostores/persistent';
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
