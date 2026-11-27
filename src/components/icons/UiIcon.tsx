/** Íconos de interfaz (viewBox 24×24, trazo). Decorativos por defecto: el texto o aria-label va en el control. */
const PATHS = {
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'm20 20-3.5-3.5'],
  cart: [
    'M6 6h15l-1.5 9h-12z',
    'M6 6 5 3H2',
    'M9 20.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z',
    'M18 20.5a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1z',
  ],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  back: ['m15 18-6-6 6-6'],
  close: ['M18 6 6 18', 'M6 6l12 12'],
  swap: ['M7 7h11l-3-3', 'M17 17H6l3 3'],
  pin: [
    'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z',
    'M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  ],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  check: ['m5 12 5 5L20 7'],
  trash: ['M4 7h16', 'M10 11v6M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  whatsapp: [
    'M3 21l1.6-4.7A8.5 8.5 0 1 1 7.8 19.6z',
    'M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z',
  ],
} as const;

export type UiIconName = keyof typeof PATHS;

interface Props {
  name: UiIconName;
  size?: number;
  class?: string;
  strokeWidth?: number;
}

export default function UiIcon({ name, size = 20, class: className, strokeWidth = 2 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={strokeWidth}
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      class={className}
    >
      {PATHS[name].map((d) => (
        <path d={d} key={d} />
      ))}
    </svg>
  );
}
