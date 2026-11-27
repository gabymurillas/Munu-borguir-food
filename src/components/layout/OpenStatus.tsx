import { useEffect, useState } from 'preact/hooks';
import { business } from '@/config/business';
import { site } from '@/config/site';
import { isOpenAt } from '@/lib/hours';

const CHECK_EVERY_MS = 60_000;

/** Estado abierto/cerrado calculado en el navegador (el HTML estático solo muestra el horario). */
export default function OpenStatus() {
  const [open, setOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () =>
      setOpen(
        isOpenAt(new Date(), business.opens, business.closes, site.timeZone, business.openDays),
      );
    update();
    const id = window.setInterval(update, CHECK_EVERY_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <span class="flex items-center gap-1.5">
      {open !== null && (
        <span
          class={`size-2 rounded-full ${open ? 'bg-success' : 'bg-danger'}`}
          aria-hidden="true"
        />
      )}
      {open === null ? '' : open ? 'Abierto · ' : 'Cerrado · '}
      {business.hoursLabel}
    </span>
  );
}
