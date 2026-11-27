import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { formatDays, formatHours } from '@/lib/business/format';
import { saveBusiness, type AdminBusiness, type Catalog } from '../api';
import SaveBar from '../components/SaveBar';
import { saveAndPublish } from '../state';

const DAYS = [
  { value: 1, short: 'L', name: 'Lunes' },
  { value: 2, short: 'M', name: 'Martes' },
  { value: 3, short: 'M', name: 'Miércoles' },
  { value: 4, short: 'J', name: 'Jueves' },
  { value: 5, short: 'V', name: 'Viernes' },
  { value: 6, short: 'S', name: 'Sábado' },
  { value: 7, short: 'D', name: 'Domingo' },
];

/** Reglas iguales a las restricciones de business_settings en la base de datos. */
export function validateBusiness(b: AdminBusiness): Partial<Record<keyof AdminBusiness, string>> {
  const errors: Partial<Record<keyof AdminBusiness, string>> = {};
  if (!/^\d{10,15}$/.test(b.whatsapp))
    errors.whatsapp = 'Solo dígitos con código de país, ej. 584121234567.';
  if (!/^\d{2}:\d{2}$/.test(b.opens)) errors.opens = 'Hora inválida.';
  if (!/^\d{2}:\d{2}$/.test(b.closes)) errors.closes = 'Hora inválida.';
  if (b.open_days.length === 0) errors.open_days = 'Elige al menos un día.';
  if (!b.address_label.trim()) errors.address_label = 'Escribe la dirección.';
  if (!b.pm_bank.trim()) errors.pm_bank = 'Escribe el banco.';
  if (!/^\d{4}$/.test(b.pm_bank_code)) errors.pm_bank_code = '4 dígitos, ej. 0102.';
  if (!/^\d{10,11}$/.test(b.pm_phone)) errors.pm_phone = '10 u 11 dígitos, ej. 04121234567.';
  if (!/^[VEJGP]?-?\d{5,10}$/i.test(b.pm_id_number))
    errors.pm_id_number = 'Ej. 12345678 o V-12345678.';
  return errors;
}

const input =
  'h-12 w-full rounded-xl font-normal border-[1.5px] border-line bg-white px-3 text-base text-ink aria-[invalid=true]:border-danger';

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ComponentChildren;
}) {
  return (
    <section class="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5">
      <div>
        <h2 class="font-display text-lg font-extrabold">{title}</h2>
        <p class="text-sm text-ink-muted">{description}</p>
      </div>
      <div class="grid gap-3.5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default function BusinessPage({
  catalog,
  onSaved,
}: {
  catalog: Catalog;
  onSaved: () => Promise<void>;
}) {
  const initial = catalog.business;
  const [form, setForm] = useState<AdminBusiness | null>(initial);
  const [saving, setSaving] = useState(false);

  if (!form || !initial) {
    return (
      <div class="py-10">
        <h1 class="font-display text-2xl font-extrabold">Datos del negocio</h1>
        <p class="mt-2 text-sm text-ink-muted">
          Falta la tabla business_settings: ejecuta la migración de la fase 2 (ver README).
        </p>
      </div>
    );
  }

  const errors = validateBusiness(form);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const set = <K extends keyof AdminBusiness>(key: K, value: AdminBusiness[K]) =>
    setForm({ ...form, [key]: value });
  const digits = (value: string) => value.replace(/\D/g, '');

  const field = (
    key: keyof AdminBusiness,
    label: string,
    props: Record<string, unknown> = {},
    hint?: string,
  ) => (
    <label class="flex flex-col gap-1.5 text-sm font-bold">
      {label}
      <input
        type="text"
        value={String(form[key])}
        onInput={(e) =>
          set(
            key,
            (props.digitsOnly ? digits(e.currentTarget.value) : e.currentTarget.value) as never,
          )
        }
        aria-invalid={Boolean(errors[key])}
        class={input}
        {...Object.fromEntries(Object.entries(props).filter(([k]) => k !== 'digitsOnly'))}
      />
      {errors[key] ? (
        <span class="text-xs font-semibold text-danger">{errors[key]}</span>
      ) : (
        hint && <span class="text-xs font-medium text-ink-muted">{hint}</span>
      )}
    </label>
  );

  const toggleDay = (day: number) =>
    set(
      'open_days',
      form.open_days.includes(day)
        ? form.open_days.filter((d) => d !== day)
        : [...form.open_days, day].sort((a, b) => a - b),
    );

  const save = async () => {
    setSaving(true);
    const payload = { ...form, pm_id_number: form.pm_id_number.toUpperCase() };
    if (await saveAndPublish(() => saveBusiness(payload))) await onSaved();
    setSaving(false);
  };

  return (
    <div class="flex flex-col gap-4">
      <div>
        <h1 class="font-display text-2xl font-extrabold lg:text-3xl">Datos del negocio</h1>
        <p class="text-sm text-ink-muted">
          Se muestran en el menú, en el footer y en el mensaje de WhatsApp
        </p>
      </div>

      <Card title="Contacto" description="Número que recibe los pedidos por WhatsApp.">
        {field(
          'whatsapp',
          'WhatsApp de pedidos',
          { inputMode: 'tel', autocomplete: 'tel', digitsOnly: true },
          'Con código de país (58), sin + ni espacios.',
        )}
      </Card>

      <Card
        title="Horario"
        description={`Define el aviso "Abierto / Cerrado" (hora de Venezuela). Se verá: ${formatDays(form.open_days)} · ${formatHours(form.opens, form.closes)}`}
      >
        <label class="flex flex-col gap-1.5 text-sm font-bold">
          Abre
          <input
            type="time"
            value={form.opens}
            onInput={(e) => set('opens', e.currentTarget.value)}
            class={input}
          />
        </label>
        <label class="flex flex-col gap-1.5 text-sm font-bold">
          Cierra
          <input
            type="time"
            value={form.closes}
            onInput={(e) => set('closes', e.currentTarget.value)}
            class={input}
          />
        </label>
        <fieldset class="col-span-full flex flex-col gap-2">
          <legend class="mb-2 text-sm font-bold">Días de atención</legend>
          <div class="flex flex-wrap gap-1.5">
            {DAYS.map((d) => {
              const on = form.open_days.includes(d.value);
              return (
                <label
                  key={d.value}
                  class={`grid size-11 cursor-pointer place-items-center rounded-xl text-sm font-bold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink ${on ? 'bg-ink text-white' : 'bg-cream-deep text-ink-muted'}`}
                >
                  <input
                    type="checkbox"
                    class="sr-only"
                    checked={on}
                    onChange={() => toggleDay(d.value)}
                    aria-label={d.name}
                  />
                  <span aria-hidden="true">{d.short}</span>
                </label>
              );
            })}
          </div>
          {errors.open_days && (
            <span class="text-xs font-semibold text-danger">{errors.open_days}</span>
          )}
        </fieldset>
      </Card>

      <Card title="Dirección" description='Aparece en el footer y en "Retiro en el local".'>
        <div class="col-span-full">
          {field('address_label', 'Dirección visible', { maxLength: 160 })}
        </div>
        {field(
          'street',
          'Calle / urbanización',
          { maxLength: 80 },
          'Para Google (datos estructurados).',
        )}
        {field('locality', 'Ciudad', { maxLength: 80 })}
      </Card>

      <Card title="Pago Móvil" description="Datos que el cliente copia al pagar.">
        {field('pm_bank', 'Banco', { maxLength: 60 })}
        {field('pm_bank_code', 'Código del banco', {
          inputMode: 'numeric',
          maxLength: 4,
          digitsOnly: true,
        })}
        {field('pm_phone', 'Teléfono', { inputMode: 'tel', maxLength: 11, digitsOnly: true })}
        {field('pm_id_number', 'Cédula / RIF', { maxLength: 12, autocapitalize: 'characters' })}
      </Card>

      <section class="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-cream-deep px-5 py-4">
        <span class="flex flex-col">
          <strong class="text-[0.9375rem]">Tasa BCV</strong>
          <span class="text-sm text-ink-muted">
            Se actualiza sola desde ve.dolarapi.com · no hay que tocarla
          </span>
        </span>
        <span class="rounded-full bg-white px-2.5 py-1.5 text-xs font-bold">Automática</span>
      </section>

      <SaveBar
        count={dirty ? 1 : 0}
        saving={saving}
        invalid={Object.keys(errors).length > 0}
        onDiscard={() => setForm(initial)}
        onSave={save}
      />
    </div>
  );
}
