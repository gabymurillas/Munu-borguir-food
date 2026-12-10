import { useRef, useState } from 'preact/hooks';
import UiIcon from '@/components/icons/UiIcon';
import { api, ApiError } from './api';

interface Props {
  onSuccess: (name: string) => void;
}

/** Acceso al panel. Permite gestores de contraseñas y pegar (WCAG 3.3.8). */
export default function LoginForm({ onSuccess }: Props) {
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = async (event: Event) => {
    event.preventDefault();
    if (!password) {
      setError('Escribe la contraseña.');
      inputRef.current?.focus();
      return;
    }
    setSending(true);
    setError('');
    try {
      const { name } = await api.login(password);
      onSuccess(name);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo entrar.');
      setPassword('');
      inputRef.current?.focus();
    } finally {
      setSending(false);
    }
  };

  return (
    <div class="mx-auto flex w-full max-w-md flex-col gap-6 rounded-3xl border border-line bg-white p-6 shadow-lift md:p-8">
      <div class="flex flex-col gap-1.5">
        <p class="text-xs font-extrabold tracking-widest text-ink-muted uppercase">
          Panel del local
        </p>
        <h1 class="font-display text-2xl font-extrabold md:text-3xl">Entra para editar el menú</h1>
        <p class="text-sm text-ink-muted">Precios, fotos, productos nuevos y agotados.</p>
      </div>

      <form class="flex flex-col gap-4" onSubmit={submit} noValidate>
        {/* Usuario oculto: ayuda a los gestores de contraseñas a guardar la clave. */}
        <input type="text" name="username" value="admin" autocomplete="username" hidden />
        <div class="flex flex-col gap-1.5">
          <label for="admin-password" class="text-sm font-bold">
            Contraseña
          </label>
          <div class="relative">
            <input
              ref={inputRef}
              id="admin-password"
              name="password"
              // Los tipos de Preact separan "text" y "password"; el input alterna entre ambos.
              type={(visible ? 'text' : 'password') as 'text'}
              autocomplete="current-password"
              autocapitalize="off"
              autocorrect="off"
              spellcheck={false}
              autofocus
              required
              value={password}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'admin-password-error' : undefined}
              onInput={(e) => setPassword(e.currentTarget.value)}
              class={`h-12 w-full rounded-xl border-2 bg-cream/40 pr-12 pl-4 text-base outline-none focus:border-ink ${
                error ? 'border-danger' : 'border-line'
              }`}
            />
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={visible}
              class="absolute top-0 right-0 grid size-12 place-items-center rounded-xl text-ink-muted hover:text-ink"
            >
              <UiIcon name={visible ? 'eyeOff' : 'eye'} />
            </button>
          </div>
          {error && (
            <p id="admin-password-error" role="alert" class="text-sm font-semibold text-danger">
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={sending}
          class="h-12 rounded-xl bg-ink text-base font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {sending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}
