import { useEffect, useRef, useState } from 'preact/hooks';
import UiIcon from '@/components/icons/UiIcon';
import { business } from '@/config/business';

const { bank, bankCode, phone, idNumber } = business.pagoMovil;

const ROWS = [
  { key: 'banco', label: 'Banco', value: `${bankCode} · ${bank}`, copy: bankCode },
  { key: 'telefono', label: 'Teléfono', value: phone, copy: phone },
  { key: 'cedula', label: 'C.I.', value: idNumber, copy: idNumber },
];

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Datos de Pago Móvil con botones de copiar (de a uno o todos juntos). */
export default function PagoMovilCard({ amountLabel }: { amountLabel: string | null }) {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleCopy = async (key: string, text: string) => {
    if (!(await copyText(text))) return;
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div class="flex flex-col gap-2 rounded-2xl bg-ink p-4 text-white">
      {ROWS.map((row) => (
        <div key={row.key} class="flex items-center justify-between gap-3">
          <span class="text-sm">
            <span class="text-sand">{row.label}</span> <strong>{row.value}</strong>
          </span>
          <button
            type="button"
            onClick={() => handleCopy(row.key, row.copy)}
            aria-label={`Copiar ${row.label}`}
            class="flex h-9 items-center gap-1.5 rounded-lg border border-white/35 px-3 text-xs font-bold"
          >
            <UiIcon name={copied === row.key ? 'check' : 'copy'} size={14} />
            {copied === row.key ? 'Copiado' : 'Copiar'}
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => handleCopy('todo', `${bankCode}\n${phone}\n${idNumber}`)}
        class="mt-1 h-10 rounded-lg bg-brand text-sm font-bold text-ink"
      >
        {copied === 'todo' ? '¡Datos copiados!' : 'Copiar todos los datos'}
      </button>
      {amountLabel && <p class="text-xs text-sand">Monto a pagar: {amountLabel}</p>}
      <span class="sr-only" aria-live="polite">
        {copied ? 'Copiado al portapapeles' : ''}
      </span>
    </div>
  );
}
