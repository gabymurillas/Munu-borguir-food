import { useStore } from '@nanostores/preact';
import { $toast } from '../state';

export default function Toaster() {
  const toast = useStore($toast);
  return (
    <div
      aria-live="assertive"
      class="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-3"
    >
      {toast && (
        <p
          key={toast.id}
          role={toast.kind === 'error' ? 'alert' : 'status'}
          class={`pointer-events-auto max-w-md rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-lift ${
            toast.kind === 'error' ? 'bg-danger' : 'bg-success'
          }`}
        >
          {toast.message}
        </p>
      )}
    </div>
  );
}
