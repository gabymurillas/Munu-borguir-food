import UiIcon from '@/components/icons/UiIcon';
import { MAX_QUANTITY } from '@/lib/cart';

interface Props {
  value: number;
  onChange: (value: number) => void;
  /** Nombre del producto para los aria-label. */
  itemName: string;
  min?: number;
  size?: 'md' | 'lg';
}

export default function QuantityStepper({
  value,
  onChange,
  itemName,
  min = 1,
  size = 'md',
}: Props) {
  const height = size === 'lg' ? 'h-13' : 'h-11';
  const button = `grid ${height} w-11 place-items-center text-ink disabled:opacity-35`;

  return (
    <div class={`flex items-center rounded-xl border-[1.5px] border-line bg-white ${height}`}>
      <button
        type="button"
        class={button}
        aria-label={value <= 1 && min === 0 ? `Quitar ${itemName}` : `Quitar uno de ${itemName}`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <UiIcon name={value <= 1 && min === 0 ? 'trash' : 'minus'} size={18} />
      </button>
      <output class="min-w-6 text-center font-bold tabular-nums" aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        class={button}
        aria-label={`Agregar uno de ${itemName}`}
        disabled={value >= MAX_QUANTITY}
        onClick={() => onChange(value + 1)}
      >
        <UiIcon name="plus" size={18} />
      </button>
    </div>
  );
}
