interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Id del texto que nombra el interruptor. */
  labelledBy?: string;
  label?: string;
}

/** Interruptor accesible (role="switch") con área táctil de 44 px. */
export default function Switch({ checked, onChange, labelledBy, label }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      onClick={() => onChange(!checked)}
      class="grid h-11 w-14 shrink-0 place-items-center rounded-full"
    >
      <span
        class={`relative h-7 w-12 rounded-full transition-colors ${checked ? 'bg-success' : 'bg-line'}`}
      >
        <span
          class={`absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : ''
          }`}
        />
      </span>
    </button>
  );
}
