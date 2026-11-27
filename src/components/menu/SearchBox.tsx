import { useStore } from '@nanostores/preact';
import UiIcon from '@/components/icons/UiIcon';
import { $searchQuery } from '@/stores/ui';

export default function SearchBox() {
  const query = useStore($searchQuery);

  return (
    <form role="search" class="relative" onSubmit={(e) => e.preventDefault()}>
      <label for="menu-search" class="sr-only">
        Buscar en el menú
      </label>
      <UiIcon
        name="search"
        class="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-muted"
      />
      <input
        id="menu-search"
        type="search"
        autocomplete="off"
        enterkeyhint="search"
        placeholder="¿Qué se te antoja hoy?"
        value={query}
        onInput={(e) => $searchQuery.set(e.currentTarget.value)}
        class="h-12 w-full rounded-2xl border-0 bg-white pr-4 pl-12 text-base text-ink shadow-[0_2px_0_rgb(0_0_0/0.08)] placeholder:text-ink-muted focus:outline-3 focus:outline-ink"
      />
    </form>
  );
}
