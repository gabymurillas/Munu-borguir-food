import { describe, expect, it } from 'vitest';
import { addItem, priceLines } from '@/lib/cart';
import { getProduct, getTopping } from '@/lib/menu/catalog';
import { buildOrderMessage, isPaymentMethod, validateOrder, whatsappUrl } from '@/lib/order';
import type { CustomerDetails } from '@/lib/order';

const lines = priceLines(
  addItem([], {
    productId: 'borguir-clasica',
    variantId: 'default',
    toppingIds: ['tocineta'],
    note: 'sin cebolla',
  }),
  { getProduct, getTopping },
);

const customer: CustomerDetails = {
  name: 'Ana',
  fulfillment: 'delivery',
  address: 'Urb. Bella Vista, casa 4',
  payment: 'pago-movil',
};

describe('validateOrder', () => {
  it('acepta un pedido completo', () => {
    expect(validateOrder(lines, customer)).toEqual({});
  });

  it('exige dirección solo para delivery', () => {
    expect(validateOrder(lines, { ...customer, address: '' }).address).toBeDefined();
    expect(validateOrder(lines, { ...customer, address: '', fulfillment: 'pickup' })).toEqual({});
  });

  it('la ubicación compartida reemplaza a la dirección escrita', () => {
    const location = { lat: 9.9, lng: -67.35, accuracy: 20 };
    expect(validateOrder(lines, { ...customer, address: '', location })).toEqual({});
  });

  it('rechaza pedido vacío y nombre faltante', () => {
    const errors = validateOrder([], { ...customer, name: ' ' });
    expect(errors.lines).toBeDefined();
    expect(errors.name).toBeDefined();
  });
});

describe('buildOrderMessage', () => {
  it('incluye productos, extras, nota, total en Bs y datos de entrega', () => {
    const message = buildOrderMessage(lines, customer, 100);
    expect(message).toContain('*1×* Borguir Clásica — $3.20');
    expect(message).toContain('+ Tocineta');
    expect(message).toContain('Nota: sin cebolla');
    expect(message).toContain('Bs. 320,00');
    expect(message).toContain('*Dirección:* Urb. Bella Vista, casa 4');
    expect(message).toContain('*Pago:* Pago Móvil');
  });

  it('con ubicación envía el enlace del mapa y la dirección pasa a ser referencia', () => {
    const location = { lat: 9.9116, lng: -67.3539, accuracy: 12 };
    const message = buildOrderMessage(lines, { ...customer, address: 'Casa azul', location }, null);
    expect(message).toContain('*Referencia:* Casa azul');
    expect(message).toContain(
      '📍 *Ubicación* (toca para abrir el mapa):\nhttps://www.google.com/maps/search/?api=1&query=9.911600,-67.353900',
    );
    expect(message).not.toContain('aprox.');
  });

  it('avisa si la ubicación es aproximada y omite la referencia vacía', () => {
    const location = { lat: 9.9, lng: -67.35, accuracy: 340.4 };
    const message = buildOrderMessage(lines, { ...customer, address: ' ', location }, null);
    expect(message).toContain('*Ubicación (aprox. ±340 m)*');
    expect(message).not.toContain('Referencia');
  });

  it('no envía la ubicación si el pedido es para retirar', () => {
    const location = { lat: 9.9, lng: -67.35, accuracy: 10 };
    const message = buildOrderMessage(
      lines,
      { ...customer, fulfillment: 'pickup', location },
      null,
    );
    expect(message).not.toContain('Ubicación');
    expect(message).toContain('*Entrega:* Retiro en el local');
  });

  it('omite Bs si no hay tasa', () => {
    expect(buildOrderMessage(lines, customer, null)).not.toContain('Bs.');
  });

  it('codifica el mensaje en la URL de WhatsApp', () => {
    expect(whatsappUrl('584120000000', 'Hola & chao')).toBe(
      'https://wa.me/584120000000?text=Hola%20%26%20chao',
    );
  });
});

describe('isPaymentMethod', () => {
  it('acepta solo métodos vigentes', () => {
    expect(isPaymentMethod('pago-movil')).toBe(true);
    expect(isPaymentMethod('efectivo-usd')).toBe(true);
    expect(isPaymentMethod('punto-venta')).toBe(false);
    expect(isPaymentMethod('toString')).toBe(false);
  });
});
