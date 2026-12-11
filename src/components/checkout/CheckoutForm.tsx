import { useStore } from '@nanostores/preact';
import { useState } from 'preact/hooks';
import FoodIcon from '@/components/icons/FoodIcon';
import UiIcon from '@/components/icons/UiIcon';
import Price from '@/components/ui/Price';
import QuantityStepper from '@/components/ui/QuantityStepper';
import ProductImage from '@/components/menu/ProductImage';
import { site } from '@/config/site';
import { formatVes, usdCentsToVes } from '@/lib/money';
import {
  PAYMENT_LABELS,
  buildOrderMessage,
  validateOrder,
  whatsappUrl,
  type OrderErrors,
  type PaymentMethod,
} from '@/lib/order';
import { $cartTotalCents, $pricedLines, clearCart, updateQuantity } from '@/stores/cart';
import { $customer, $location } from '@/stores/customer';
import { $exchangeRate, rateValue } from '@/stores/exchange-rate';
import { LocationLink, LocationStatus } from './LocationPicker';
import PagoMovilCard from './PagoMovilCard';
import { useHydrated } from '@/hooks/useHydratedStore';

const inputClass =
  'h-12 rounded-xl border-[1.5px] border-line bg-white px-3 text-base font-normal text-ink placeholder:text-ink-muted aria-[invalid=true]:border-danger';

export default function CheckoutForm() {
  const lines = useStore($pricedLines);
  const total = useStore($cartTotalCents);
  const customer = useStore($customer);
  const location = useStore($location);
  const rate = rateValue(useStore($exchangeRate));
  const [errors, setErrors] = useState<OrderErrors>({});
  const hydrated = useHydrated();

  const totalVes = rate ? formatVes(usdCentsToVes(total, rate)) : null;

  const handleSubmit = (event: Event) => {
    event.preventDefault();
    const details = { ...customer, location };
    const found = validateOrder(lines, details);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const firstField = found.name ? 'nombre' : found.address ? 'direccion' : null;
      if (firstField) document.getElementById(firstField)?.focus();
      return;
    }
    const message = buildOrderMessage(lines, details, rate);
    window.location.assign(whatsappUrl(site.contact.whatsapp, message));
  };

  if (!hydrated) {
    return (
      <div
        // Claves distintas: Preact no reutiliza el esqueleto como tarjeta (contaría como salto).
        key="cargando"
        class="flex min-h-[75svh] flex-col gap-3"
        aria-busy="true"
        aria-label="Cargando tu pedido"
      >
        <div class="h-20 animate-pulse rounded-2xl bg-cream-deep" />
        <div class="h-20 animate-pulse rounded-2xl bg-cream-deep" />
        <div class="h-48 animate-pulse rounded-2xl bg-cream-deep" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div key="vacio" class="min-h-[75svh]">
        <div class="flex flex-col items-center gap-4 rounded-3xl border border-line bg-white px-6 py-14 text-center">
          <FoodIcon name="burger" size={64} strokeWidth={1.5} class="text-ink-muted" />
          <h2 class="font-display text-xl font-extrabold">Tu pedido está vacío</h2>
          <p class="max-w-xs text-sm text-ink-muted">
            Agrega tus hamburguesas, perros o combos favoritos y vuelve aquí para enviarlo.
          </p>
          <a
            href="/"
            class="grid h-12 place-items-center rounded-xl bg-ink px-6 font-bold text-white"
          >
            Ver el menú
          </a>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      class="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start"
    >
      <div class="flex flex-col gap-6">
        <section aria-labelledby="productos" class="flex flex-col gap-2.5">
          <div class="flex items-baseline justify-between">
            <h2 id="productos" class="font-display text-lg font-extrabold">
              Productos
            </h2>
            <button
              type="button"
              onClick={clearCart}
              class="flex items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink"
            >
              <UiIcon name="trash" size={16} /> Vaciar
            </button>
          </div>
          <ul class="flex flex-col gap-2.5">
            {lines.map((line) => (
              <li
                key={line.key}
                class="flex items-center gap-3 rounded-2xl border border-line bg-white p-2.5"
              >
                <ProductImage
                  product={line.product}
                  class="size-14 shrink-0 rounded-xl"
                  iconSize={30}
                />
                <div class="flex min-w-0 flex-1 flex-col">
                  <span class="text-sm font-bold">
                    {line.product.name}
                    {line.variantLabel && ` (${line.variantLabel})`}
                  </span>
                  {line.toppings.length > 0 && (
                    <span class="text-xs text-ink-muted">
                      + {line.toppings.map((t) => t.name).join(', ')}
                    </span>
                  )}
                  {line.note && <span class="text-xs text-ink-muted italic">“{line.note}”</span>}
                  <span class="mt-0.5">
                    <Price cents={line.totalCents} />
                  </span>
                </div>
                <QuantityStepper
                  value={line.quantity}
                  min={0}
                  itemName={line.product.name}
                  onChange={(q) => updateQuantity(line.key, q)}
                />
              </li>
            ))}
          </ul>
          <a href="/" class="self-start py-2 text-sm font-bold underline-offset-4 hover:underline">
            + Agregar más productos
          </a>
        </section>

        <section aria-labelledby="entrega" class="flex flex-col gap-3">
          <h2 id="entrega" class="font-display text-lg font-extrabold">
            ¿Cómo lo recibes?
          </h2>
          <div
            role="radiogroup"
            aria-labelledby="entrega"
            class="grid grid-cols-2 gap-1 rounded-2xl bg-cream-deep p-1"
          >
            {(['delivery', 'pickup'] as const).map((option) => {
              const selected = customer.fulfillment === option;
              return (
                <label
                  key={option}
                  class={`grid h-11 cursor-pointer place-items-center rounded-xl text-sm font-bold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink ${
                    selected ? 'bg-ink text-white' : 'text-ink'
                  }`}
                >
                  <input
                    type="radio"
                    name="fulfillment"
                    value={option}
                    checked={selected}
                    onChange={() => $customer.setKey('fulfillment', option)}
                    class="sr-only"
                  />
                  {option === 'delivery' ? 'Delivery' : 'Retiro en el local'}
                </label>
              );
            })}
          </div>

          <label class="flex flex-col gap-1.5 text-sm font-bold" for="nombre">
            Nombre
            <input
              id="nombre"
              type="text"
              autocomplete="name"
              value={customer.name}
              onInput={(e) => $customer.setKey('name', e.currentTarget.value)}
              placeholder="¿A nombre de quién?"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'nombre-error' : undefined}
              class={inputClass}
            />
            {errors.name && (
              <span id="nombre-error" class="text-xs font-semibold text-danger">
                {errors.name}
              </span>
            )}
          </label>

          {customer.fulfillment === 'delivery' ? (
            <div class="flex flex-col gap-1.5">
              <div class="flex flex-wrap items-center justify-between gap-x-3">
                <label class="text-sm font-bold" for="direccion">
                  {location ? (
                    <>
                      Punto de referencia <span class="font-normal text-ink-muted">(opcional)</span>
                    </>
                  ) : (
                    'Dirección o punto de referencia'
                  )}
                </label>
                <LocationLink />
              </div>
              <input
                id="direccion"
                type="text"
                autocomplete="street-address"
                value={customer.address}
                onInput={(e) => $customer.setKey('address', e.currentTarget.value)}
                placeholder={
                  location ? 'Casa azul, portón negro, frente a…' : 'Urb. Bella Vista, calle…'
                }
                aria-invalid={Boolean(errors.address)}
                aria-describedby={errors.address ? 'direccion-error' : undefined}
                class={inputClass}
              />
              {errors.address && (
                <span id="direccion-error" class="text-xs font-semibold text-danger">
                  {errors.address}
                </span>
              )}
              <LocationStatus />
            </div>
          ) : (
            <p class="flex items-center gap-2 rounded-xl bg-white p-3 text-sm">
              <UiIcon name="pin" class="shrink-0" /> Retira en {site.address.label}
            </p>
          )}
        </section>

        <fieldset class="flex flex-col gap-2.5">
          <legend class="mb-3 font-display text-lg font-extrabold">Método de pago</legend>
          {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((method) => {
            const selected = customer.payment === method;
            return (
              <div key={method} class="flex flex-col gap-2">
                <label
                  class={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border-[1.5px] bg-white px-3 text-sm ${
                    selected ? 'border-ink font-bold' : 'border-line font-semibold'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={method}
                    checked={selected}
                    onChange={() => $customer.setKey('payment', method)}
                    class="size-5 accent-ink"
                  />
                  {PAYMENT_LABELS[method]}
                </label>
                {selected && method === 'pago-movil' && <PagoMovilCard amountLabel={totalVes} />}
              </div>
            );
          })}
        </fieldset>
      </div>

      <aside class="sticky bottom-0 -mx-4 flex flex-col gap-2 rounded-t-3xl border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:top-6 lg:mx-0 lg:rounded-3xl lg:border lg:p-5">
        <div class="flex justify-between text-sm text-ink-muted">
          <span>Subtotal</span>
          <Price cents={total} class="text-sm font-semibold" />
        </div>
        <div class="flex justify-between text-sm text-ink-muted">
          <span>Delivery</span>
          <span>
            {customer.fulfillment === 'delivery' ? 'Se confirma por WhatsApp' : 'Sin costo'}
          </span>
        </div>
        <div class="flex items-baseline justify-between pt-1">
          <span class="font-display text-lg font-extrabold">Total</span>
          <Price cents={total} class="text-2xl" withSecondary />
        </div>
        {errors.lines && <p class="text-sm font-semibold text-danger">{errors.lines}</p>}
        <button
          type="submit"
          class="mt-1 flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-success text-base font-bold text-white hover:brightness-110"
        >
          <UiIcon name="whatsapp" size={22} /> Enviar pedido por WhatsApp
        </button>
        <p class="text-center text-xs text-ink-muted">
          Te confirmamos el pedido y el tiempo de entrega por WhatsApp.
        </p>
      </aside>
    </form>
  );
}
