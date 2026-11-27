import { useState } from 'preact/hooks';
import { supabase } from '../supabase';

type Mode = 'login' | 'forgot' | 'sent';

const input =
  'h-12.5 rounded-xl border-[1.5px] border-line bg-white px-3.5 text-base font-normal text-ink placeholder:text-ink-muted';

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const passwordProps = {
    required: true,
    autocomplete: 'current-password',
    value: password,
    onInput: (e: { currentTarget: HTMLInputElement }) => setPassword(e.currentTarget.value),
    class: `${input} flex-1 pr-14`,
  } as const;

  const submit = async (event: Event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    if (mode === 'login') {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) setError('Correo o contraseña incorrectos.');
    } else {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/admin/`,
      });
      if (resetError) setError('No se pudo enviar el correo. Intenta más tarde.');
      else setMode('sent');
    }
    setBusy(false);
  };

  return (
    <div class="flex min-h-dvh flex-col bg-cream">
      <div class="flex flex-col items-center gap-3 rounded-b-[2rem] bg-brand px-6 pt-16 pb-12">
        <span class="font-logo text-[2.125rem] leading-none">BORGUIR ADMIN</span>
        <span class="text-sm font-semibold">Panel de administración del menú</span>
      </div>

      <div class="mx-auto w-full max-w-sm px-6 py-8">
        {mode === 'sent' ? (
          <div class="flex flex-col gap-4" role="status">
            <h1 class="font-display text-2xl font-extrabold">Revisa tu correo</h1>
            <p class="text-sm text-ink-muted">
              Si {email} tiene acceso, te enviamos un enlace para crear una contraseña nueva.
            </p>
            <button
              type="button"
              onClick={() => setMode('login')}
              class="self-start py-2 text-sm font-bold"
            >
              ← Volver a iniciar sesión
            </button>
          </div>
        ) : (
          <form onSubmit={submit} class="flex flex-col gap-4">
            <h1 class="font-display text-2xl font-extrabold">
              {mode === 'login' ? 'Inicia sesión' : 'Recuperar contraseña'}
            </h1>
            <label class="flex flex-col gap-1.5 text-sm font-bold">
              Correo
              <input
                type="email"
                required
                autocomplete="username"
                value={email}
                onInput={(e) => setEmail(e.currentTarget.value)}
                class={input}
              />
            </label>
            {mode === 'login' && (
              <label class="flex flex-col gap-1.5 text-sm font-bold">
                Contraseña
                <span class="relative flex">
                  {showPassword ? (
                    <input type="text" {...passwordProps} />
                  ) : (
                    <input type="password" {...passwordProps} />
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={showPassword}
                    class="absolute top-0.75 right-0.75 grid size-11 place-items-center text-ink-muted"
                  >
                    {showPassword ? 'Ocultar' : 'Ver'}
                  </button>
                </span>
              </label>
            )}
            {error && (
              <p role="alert" class="text-sm font-semibold text-danger">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              class="mt-1 h-13.5 rounded-xl bg-ink font-bold text-white disabled:opacity-60"
            >
              {busy ? 'Un momento…' : mode === 'login' ? 'Entrar' : 'Enviar enlace'}
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setMode(mode === 'login' ? 'forgot' : 'login');
              }}
              class="self-center p-2.5 text-sm font-semibold"
            >
              {mode === 'login' ? '¿Olvidaste tu contraseña?' : '← Volver'}
            </button>
          </form>
        )}
      </div>
      <p class="mt-auto mb-7 text-center text-xs text-ink-muted">
        Solo personal autorizado de Borguir Food
      </p>
    </div>
  );
}

/** Pantalla tras abrir el enlace de recuperación: define la contraseña nueva. */
export function NewPasswordPage({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: Event) => {
    event.preventDefault();
    if (password.length < 8) return setError('Usa al menos 8 caracteres.');
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) setError('No se pudo cambiar la contraseña. Pide un enlace nuevo.');
    else onDone();
  };

  return (
    <form
      onSubmit={submit}
      class="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 px-6"
    >
      <h1 class="font-display text-2xl font-extrabold">Crea tu contraseña nueva</h1>
      <label class="flex flex-col gap-1.5 text-sm font-bold">
        Contraseña nueva
        <input
          type="password"
          autocomplete="new-password"
          minLength={8}
          required
          value={password}
          onInput={(e) => setPassword(e.currentTarget.value)}
          class={input}
        />
      </label>
      {error && (
        <p role="alert" class="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        class="h-13.5 rounded-xl bg-ink font-bold text-white disabled:opacity-60"
      >
        Guardar contraseña
      </button>
    </form>
  );
}
