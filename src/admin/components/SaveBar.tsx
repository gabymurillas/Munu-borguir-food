interface Props {
  count: number;
  saving: boolean;
  invalid?: boolean;
  onDiscard: () => void;
  onSave: () => void;
}

/** Barra fija de cambios pendientes: el dueño edita varias cosas y publica una sola vez. */
export default function SaveBar({ count, saving, invalid, onDiscard, onSave }: Props) {
  if (count === 0) return null;
  return (
    <div class="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 px-3 lg:bottom-6 lg:left-auto lg:px-6">
      <div
        role="region"
        aria-label="Cambios sin guardar"
        class="mx-auto flex max-w-xl items-center gap-2 rounded-2xl border-[1.5px] border-ink bg-white py-2.5 pr-2.5 pl-4 shadow-lift"
      >
        <span
          class="min-w-0 flex-1 text-[0.8125rem] leading-tight font-bold sm:text-sm"
          aria-live="polite"
        >
          {invalid ? (
            'Revisa los montos en rojo'
          ) : (
            <>
              {count} {count === 1 ? 'cambio' : 'cambios'}
              <span class="hidden sm:inline"> sin guardar</span>
            </>
          )}
        </span>
        <button
          type="button"
          onClick={onDiscard}
          disabled={saving}
          class="h-11 shrink-0 rounded-xl px-2.5 text-sm font-bold text-ink-muted disabled:opacity-50"
        >
          Descartar
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving || invalid}
          class="h-11 shrink-0 rounded-xl bg-success px-4 text-sm font-bold text-white disabled:opacity-50"
        >
          {saving ? 'Guardando…' : 'Guardar y publicar'}
        </button>
      </div>
    </div>
  );
}
