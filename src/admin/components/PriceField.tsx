import { parsePrice } from '../format';

interface Props {
  value: string;
  onInput: (value: string) => void;
  label: string;
  /** Muestra la etiqueta visible (si no, solo para lectores de pantalla). */
  showLabel?: boolean;
  highlighted?: boolean;
  size?: 'md' | 'lg';
}

/** Campo de precio en USD que marca en rojo un monto inválido mientras se escribe. */
export default function PriceField({
  value,
  onInput,
  label,
  showLabel,
  highlighted,
  size = 'md',
}: Props) {
  const invalid = value.trim() !== '' && parsePrice(value) === null;
  return (
    <label class={`flex flex-col gap-1.5 text-sm font-bold ${showLabel ? '' : 'w-24 shrink-0'}`}>
      <span class={showLabel ? '' : 'sr-only'}>{label}</span>
      <span
        class={`flex items-center gap-0.5 rounded-xl border-[1.5px] bg-white px-2.5 ${
          size === 'lg' ? 'h-12.5 text-lg' : 'h-11 text-base'
        } ${invalid ? 'border-danger' : highlighted ? 'border-ink bg-[#fff7db]' : 'border-line'}`}
      >
        <span aria-hidden="true">$</span>
        <input
          type="text"
          inputMode="decimal"
          autocomplete="off"
          value={value}
          onInput={(e) => onInput(e.currentTarget.value)}
          aria-invalid={invalid}
          class="w-full min-w-0 border-0 bg-transparent font-bold text-ink tabular-nums outline-none"
        />
      </span>
      {invalid && showLabel && (
        <span class="text-xs font-semibold text-danger">Escribe un monto como 3.50</span>
      )}
    </label>
  );
}
