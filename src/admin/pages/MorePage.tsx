import { supabase } from '../supabase';

const LINKS = [
  { href: '#/categorias', label: 'Categorías', hint: 'Orden, formato y visibilidad' },
  { href: '#/promos', label: 'Promos', hint: 'Banners al inicio del menú' },
  {
    href: '#/negocio',
    label: 'Datos del negocio',
    hint: 'Horario, dirección, WhatsApp y Pago Móvil',
  },
];

/** Menú "Más" del celular: secciones que no entran en la barra inferior. */
export default function MorePage({ email }: { email: string }) {
  return (
    <div class="flex flex-col gap-4">
      <h1 class="font-display text-2xl font-extrabold">Más</h1>
      <ul class="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
        {LINKS.map((l) => (
          <li key={l.href} class="border-b border-cream-deep last:border-0">
            <a href={l.href} class="flex min-h-15 items-center justify-between gap-3 px-4 py-3">
              <span class="flex flex-col">
                <span class="font-bold">{l.label}</span>
                <span class="text-xs text-ink-muted">{l.hint}</span>
              </span>
              <span aria-hidden="true">›</span>
            </a>
          </li>
        ))}
      </ul>
      <a
        href="/"
        target="_blank"
        rel="noopener"
        class="flex min-h-13 items-center justify-between rounded-2xl border border-line bg-white px-4 font-bold"
      >
        Ver menú público <span aria-hidden="true">↗</span>
      </a>
      <div class="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 text-sm">
        <span class="text-ink-muted">Sesión iniciada como</span>
        <strong class="truncate">{email}</strong>
        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          class="mt-1 h-11 rounded-xl border-[1.5px] border-ink font-bold"
        >
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
