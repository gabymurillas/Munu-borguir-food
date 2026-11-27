import type { CategoryIcon } from '@/lib/menu/types';

/**
 * Íconos de línea de la marca (viewBox 48×48). Los mismos trazos forman el patrón de
 * fondo en `src/assets/patterns/food-pattern.svg`: si cambias uno, actualiza el otro.
 */
const PATHS: Record<CategoryIcon, string[]> = {
  burger: [
    'M8 22c0-8 7-13 16-13s16 5 16 13z',
    'M18 14.5l1 1M24 13v1.5M30 14.5l-1 1',
    'M6 26c2 2 4-2 6 0s4 2 6 0 4-2 6 0 4 2 6 0 4-2 6 0 4 2 6 0',
    'M8 30h32a2 2 0 0 1 0 4H8a2 2 0 0 1 0-4z',
    'M9 37h30c0 3-2 5-5 5H14c-3 0-5-2-5-5z',
  ],
  hotdog: [
    'M6 22c0-5 4-7 8-7h20c4 0 8 2 8 7v4c0 5-4 7-8 7H14c-4 0-8-2-8-7z',
    'M4 24c0-3 2-4 4-4h32c2 0 4 1 4 4s-2 4-4 4H8c-2 0-4-1-4-4z',
    'M12 24l3-2 3 2 3-2 3 2 3-2 3 2 3-2 3 2',
  ],
  fries: [
    'M16 20l-1-12M20 20V6M24 20V5M28 20V6M32 20l1-12',
    'M12 20h24l-3 22H15z',
    'M12 20c4 3 20 3 24 0',
  ],
  drink: ['M13 14h22l-3 28H16z', 'M11 10h26v4H11z', 'M24 10l3-7h6', 'M14.5 24h19'],
  combo: [
    'M12 18h24l-2 24H14z',
    'M18 18v-4a6 6 0 0 1 12 0v4',
    'M24 26l1.8 3.6 4 .6-2.9 2.8.7 4L24 35.1l-3.6 1.9.7-4-2.9-2.8 4-.6z',
  ],
};

interface Props {
  name: CategoryIcon;
  size?: number;
  class?: string;
  strokeWidth?: number;
}

export default function FoodIcon({ name, size = 48, class: className, strokeWidth = 2 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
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
