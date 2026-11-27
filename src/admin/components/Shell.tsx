import { useStore } from '@nanostores/preact';
import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { timeAgo } from '../format';
import type { Route } from '../router';
import { $publish, refreshPublishInfo, retryPublish } from '../state';
import { supabase } from '../supabase';

const NAV: { href: string; label: string; match: Route['name'][]; icon: string }[] = [
  {
    href: '#/productos',
    label: 'Productos',
    match: ['products', 'product'],
    icon: 'M4 6h16M4 12h16M4 18h10',
  },
  { href: '#/toppings', label: 'Toppings', match: ['toppings'], icon: 'M12 3v18M3 12h18' },
];

function NavIcon({ d }: { d: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

function PublishBadge({ tone }: { tone: 'dark' | 'light' }) {
  const state = useStore($publish);
  const [, tick] = useState(0);
  useEffect(() => {
    void refreshPublishInfo();
    const id = window.setInterval(() => tick((n) => n + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const base = `flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
    tone === 'dark' ? 'bg-white/12 text-white' : 'border border-line bg-white'
  }`;

  if (state.status === 'publishing') {
    return (
      <span class={base} role="status">
        <span class="size-2 animate-pulse rounded-full bg-brand" /> Publicando…
      </span>
    );
  }
  if (state.status === 'error') {
    return (
      <button
        type="button"
        onClick={() => void retryPublish()}
        class={`${base} min-h-9`}
        title={state.message}
      >
        <span class="size-2 rounded-full bg-danger" /> Sin publicar · Reintentar
      </button>
    );
  }
  return (
    <span class={base}>
      <span class="size-2 rounded-full bg-[#4ade80]" />
      {state.lastAt ? `Publicado · ${timeAgo(state.lastAt)}` : 'Al día'}
    </span>
  );
}

export default function Shell({
  route,
  email,
  children,
}: {
  route: Route;
  email: string;
  children: ComponentChildren;
}) {
  const signOut = () => void supabase.auth.signOut();

  return (
    <div class="min-h-dvh bg-cream lg:flex">
      {/* Escritorio: menú lateral */}
      <aside class="hidden w-64 shrink-0 flex-col gap-6 bg-ink p-4 pt-6 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <span class="px-2 font-logo text-[1.875rem] leading-none text-brand">BORGUIR ADMIN</span>
        <nav aria-label="Secciones del panel" class="flex flex-col gap-1">
          {NAV.map((item) => {
            const active = item.match.includes(route.name);
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                class={`flex items-center gap-2.5 rounded-xl p-3 text-sm font-semibold ${
                  active ? 'bg-brand text-ink' : 'text-white hover:bg-white/10'
                }`}
              >
                <NavIcon d={item.icon} />
                {item.label}
              </a>
            );
          })}
        </nav>
        <div class="mt-auto flex flex-col gap-1.5 border-t border-white/15 p-3 text-sm">
          <span class="text-sand">Sesión iniciada</span>
          <strong class="truncate">{email}</strong>
          <button type="button" onClick={signOut} class="self-start py-1 font-bold text-brand">
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        {/* Móvil: barra superior */}
        <header class="sticky top-0 z-20 flex items-center justify-between gap-2 bg-ink px-4 py-3 lg:hidden">
          <span class="font-logo text-[1.625rem] leading-none text-brand">BORGUIR ADMIN</span>
          <PublishBadge tone="dark" />
        </header>
        <div class="hidden justify-end px-8 pt-6 lg:flex">
          <div class="flex items-center gap-3">
            <PublishBadge tone="light" />
            <a
              href="/"
              target="_blank"
              rel="noopener"
              class="text-sm font-bold underline-offset-4 hover:underline"
            >
              Ver menú ↗
            </a>
          </div>
        </div>

        <main
          id="contenido"
          class="mx-auto w-full max-w-5xl flex-1 px-4 pt-4 pb-44 lg:px-8 lg:pb-28"
        >
          {children}
        </main>
      </div>

      {/* Móvil: navegación inferior */}
      <nav
        aria-label="Secciones del panel"
        class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV.map((item) => {
          const active = item.match.includes(route.name);
          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              class={`flex flex-col items-center gap-0.5 py-2.5 text-[0.6875rem] ${active ? 'font-bold text-ink' : 'font-medium text-ink-muted'}`}
            >
              <NavIcon d={item.icon} />
              {item.label}
            </a>
          );
        })}
        <button
          type="button"
          onClick={signOut}
          class="flex flex-col items-center gap-0.5 py-2.5 text-[0.6875rem] font-medium text-ink-muted"
        >
          <NavIcon d="M15 4h4v16h-4M10 17l5-5-5-5M15 12H3" />
          Salir
        </button>
      </nav>
    </div>
  );
}
