interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}

/** Interruptor accesible (role="switch") con área táctil de 44 px. */
export default function Switch({ checked, onChange, label, disabled }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      class="grid h-11 w-13 shrink-0 place-items-center disabled:opacity-40"
    >
      <span
        class={`relative block h-6.5 w-11 rounded-full transition-colors ${checked ? 'bg-success' : 'bg-[#d9c6a3]'}`}
      >
        <span
          class={`absolute top-0.75 size-5 rounded-full bg-white shadow transition-[left] ${checked ? 'left-5.25' : 'left-0.75'}`}
        />
      </span>
    </button>
  );
}
