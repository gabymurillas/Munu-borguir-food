interface Props {
  index: number;
  total: number;
  label: string;
  onMove: (from: number, to: number) => void;
}

/**
 * Subir/bajar un elemento de una lista. Se prefiere a arrastrar: funciona igual con el dedo,
 * con teclado y con lector de pantalla.
 */
export default function MoveButtons({ index, total, label, onMove }: Props) {
  const button =
    'grid size-11 place-items-center rounded-lg text-ink disabled:opacity-25 hover:bg-cream-deep';
  return (
    <span class="flex shrink-0 flex-col">
      <button
        type="button"
        class={`${button} h-8`}
        aria-label={`Subir ${label}`}
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m18 15-6-6-6 6" />
        </svg>
      </button>
      <button
        type="button"
        class={`${button} h-8`}
        aria-label={`Bajar ${label}`}
        disabled={index === total - 1}
        onClick={() => onMove(index, index + 1)}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </span>
  );
}
