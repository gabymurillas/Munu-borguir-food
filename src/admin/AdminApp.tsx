import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'preact/hooks';
import { isCurrentUserAdmin, loadCatalog, type Catalog } from './api';
import Shell from './components/Shell';
import Toaster from './components/Toaster';
import LoginPage, { NewPasswordPage } from './pages/LoginPage';
import ProductEditor from './pages/ProductEditor';
import ProductsPage from './pages/ProductsPage';
import BusinessPage from './pages/BusinessPage';
import CategoriesPage from './pages/CategoriesPage';
import MorePage from './pages/MorePage';
import PromosPage from './pages/PromosPage';
import ToppingsPage from './pages/ToppingsPage';
import { useRoute } from './router';
import { showToast } from './state';
import { isConfigured, supabase } from './supabase';

type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'recovery' }
  | { status: 'no-access'; email: string }
  | { status: 'ready'; session: Session };

function Centered({ children }: { children: preact.ComponentChildren }) {
  return <div class="grid min-h-dvh place-items-center bg-cream p-6 text-center">{children}</div>;
}

export default function AdminApp() {
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' });
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loadError, setLoadError] = useState('');
  const route = useRoute();

  useEffect(() => {
    if (!isConfigured) return;
    const resolve = async (session: Session | null) => {
      if (!session) return setAuth({ status: 'signed-out' });
      const admin = await isCurrentUserAdmin().catch(() => false);
      setAuth(
        admin
          ? { status: 'ready', session }
          : { status: 'no-access', email: session.user.email ?? '' },
      );
    };
    void supabase.auth.getSession().then(({ data }) => resolve(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setAuth({ status: 'recovery' });
      else if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') void resolve(session);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const reload = useCallback(async () => {
    try {
      setCatalog(await loadCatalog());
      setLoadError('');
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'No se pudo cargar el menú.');
    }
  }, []);

  useEffect(() => {
    if (auth.status === 'ready') void reload();
  }, [auth.status, reload]);

  if (!isConfigured) {
    return (
      <Centered>
        <div class="max-w-sm">
          <h1 class="font-display text-2xl font-extrabold">Panel sin configurar</h1>
          <p class="mt-2 text-sm text-ink-muted">
            Faltan PUBLIC_SUPABASE_URL y PUBLIC_SUPABASE_ANON_KEY. Revisa el README.
          </p>
        </div>
      </Centered>
    );
  }
  if (auth.status === 'loading')
    return (
      <Centered>
        <p class="text-sm text-ink-muted">Cargando…</p>
      </Centered>
    );
  if (auth.status === 'signed-out')
    return (
      <>
        <LoginPage />
        <Toaster />
      </>
    );
  if (auth.status === 'recovery') {
    return (
      <NewPasswordPage
        onDone={() => {
          showToast('success', 'Contraseña actualizada.');
          void supabase.auth
            .getSession()
            .then(
              ({ data }) => data.session && setAuth({ status: 'ready', session: data.session }),
            );
        }}
      />
    );
  }
  if (auth.status === 'no-access') {
    return (
      <Centered>
        <div class="flex max-w-sm flex-col items-center gap-3">
          <h1 class="font-display text-2xl font-extrabold">Sin acceso</h1>
          <p class="text-sm text-ink-muted">
            La cuenta {auth.email} no tiene permiso para administrar el menú.
          </p>
          <button
            type="button"
            onClick={() => void supabase.auth.signOut()}
            class="h-11 rounded-xl bg-ink px-5 font-bold text-white"
          >
            Cerrar sesión
          </button>
        </div>
      </Centered>
    );
  }

  return (
    <Shell route={route} email={auth.session.user.email ?? ''}>
      {loadError ? (
        <div class="flex flex-col items-start gap-3 py-10" role="alert">
          <h1 class="font-display text-xl font-extrabold">No se pudo cargar el menú</h1>
          <p class="text-sm text-ink-muted">{loadError}</p>
          <button
            type="button"
            onClick={() => void reload()}
            class="h-11 rounded-xl bg-ink px-5 font-bold text-white"
          >
            Reintentar
          </button>
        </div>
      ) : !catalog ? (
        <p class="py-10 text-sm text-ink-muted">Cargando menú…</p>
      ) : route.name === 'product' ? (
        <ProductEditor
          key={route.id ?? 'nuevo'}
          catalog={catalog}
          productId={route.id}
          onSaved={reload}
        />
      ) : route.name === 'categories' ? (
        <CategoriesPage
          key={catalog.categories.map((c) => c.id).join()}
          catalog={catalog}
          onSaved={reload}
        />
      ) : route.name === 'promos' ? (
        <PromosPage key={JSON.stringify(catalog.promos)} catalog={catalog} onSaved={reload} />
      ) : route.name === 'business' ? (
        <BusinessPage key={JSON.stringify(catalog.business)} catalog={catalog} onSaved={reload} />
      ) : route.name === 'more' ? (
        <MorePage email={auth.session.user.email ?? ''} />
      ) : route.name === 'toppings' ? (
        <ToppingsPage
          key={catalog.toppings.map((t) => t.id).join()}
          catalog={catalog}
          onSaved={reload}
        />
      ) : (
        <ProductsPage catalog={catalog} onSaved={reload} />
      )}
      <Toaster />
    </Shell>
  );
}
