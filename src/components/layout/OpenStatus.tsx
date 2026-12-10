import { useEffect, useState } from 'preact/hooks';
import { site } from '@/config/site';
import { isOpenAt } from '@/lib/hours';

const CHECK_EVERY_MS = 60_000;

/** Estado abierto/cerrado calculado en el navegador (el HTML estático solo muestra el horario). */
export default function OpenStatus() {
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () =>
      setOpen(isOpenAt(new Date(), site.hours.opens, site.hours.closes, site.timeZone));
    update();
    const id = window.setInterval(update, CHECK_EVERY_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span class="flex items-center gap-1.5">
      <span
        class={`size-2 rounded-full ${open === null ? 'bg-ink/25' : open ? 'bg-success' : 'bg-danger'}`}
        aria-hidden="true"
      />
      {/* Antes de calcularlo, reserva el ancho del texto para que el header no salte. */}
      {open === null ? (
        <span class="invisible" aria-hidden="true">
          Abierto ·{' '}
        </span>
      ) : open ? (
        'Abierto · '
      ) : (
        'Cerrado · '
      )}
      {site.hours.label}
    </span>
  );
}
