import { z } from 'zod';

/**
 * Esquema del archivo `src/data/menu.json` tal como lo edita una persona.
 * Se usa en build (falla si el menú es inválido) y en los tests, nunca en el navegador.
 */
const id = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Usa minúsculas, números y guiones (ej. "borguir-doble")');

const price = z.number().nonnegative().multipleOf(0.01);

const variantSchema = z.object({
  id,
  label: z.string().min(1),
  price,
});

const productSchema = z
  .object({
    id,
    categoryId: id,
    name: z.string().min(1),
    description: z.string().min(1).optional(),
    /** Ruta en public/ ("/images/…") o URL https (Supabase Storage). */
    image: z
      .string()
      .regex(/^(\/|https:\/\/)/, 'Debe empezar con "/" o "https://"')
      .optional(),
    price: price.optional(),
    variants: z.array(variantSchema).min(2).optional(),
    featured: z.boolean().optional(),
    badge: z.string().min(1).max(12).optional(),
    /** false = se muestra como "Agotado" y no se puede pedir. */
    available: z.boolean().optional(),
  })
  .refine((p) => (p.price === undefined) !== (p.variants === undefined), {
    message: 'Cada producto necesita "price" o "variants" (no ambos).',
  });

const categorySchema = z.object({
  id,
  name: z.string().min(1),
  description: z.string().min(1).optional(),
  icon: z.enum(['burger', 'hotdog', 'fries', 'drink', 'combo']),
  allowToppings: z.boolean().optional(),
  /** "list" = filas compactas (combos, bebidas); por defecto, grilla de tarjetas. */
  layout: z.enum(['grid', 'list']).optional(),
  /** false = la categoría y sus productos no se muestran. */
  visible: z.boolean().optional(),
});

const toppingSchema = z.object({
  id,
  name: z.string().min(1),
  price,
  available: z.boolean().optional(),
});

const promoSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('product'), productId: id, eyebrow: z.string().min(1) }),
  z.object({
    kind: z.literal('category'),
    categoryId: id,
    eyebrow: z.string().min(1),
    title: z.string().min(1),
  }),
]);

const findDuplicates = (ids: string[]) => ids.filter((value, i) => ids.indexOf(value) !== i);

export const menuSchema = z
  .object({
    categories: z.array(categorySchema).min(1),
    toppings: z.array(toppingSchema),
    products: z.array(productSchema).min(1),
    promos: z.array(promoSchema),
  })
  .superRefine((menu, ctx) => {
    const categoryIds = new Set(menu.categories.map((c) => c.id));
    const productIds = new Set(menu.products.map((p) => p.id));

    for (const [path, list] of [
      ['categories', menu.categories],
      ['toppings', menu.toppings],
      ['products', menu.products],
    ] as const) {
      for (const dup of findDuplicates(list.map((item) => item.id))) {
        ctx.addIssue({ code: 'custom', path: [path], message: `id duplicado: "${dup}"` });
      }
    }

    menu.products.forEach((product, i) => {
      if (!categoryIds.has(product.categoryId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['products', i, 'categoryId'],
          message: `La categoría "${product.categoryId}" no existe`,
        });
      }
      for (const dup of findDuplicates(product.variants?.map((v) => v.id) ?? [])) {
        ctx.addIssue({
          code: 'custom',
          path: ['products', i, 'variants'],
          message: `variante duplicada: "${dup}"`,
        });
      }
    });

    menu.promos.forEach((promo, i) => {
      const exists =
        promo.kind === 'product'
          ? productIds.has(promo.productId)
          : categoryIds.has(promo.categoryId);
      if (!exists) {
        ctx.addIssue({
          code: 'custom',
          path: ['promos', i],
          message: 'La promo apunta a algo que no existe',
        });
      }
    });
  });

export type MenuInput = z.input<typeof menuSchema>;

/** Lanza un error legible si el menú no cumple el esquema. */
export function assertValidMenu(data: unknown): asserts data is MenuInput {
  const result = menuSchema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  • ${issue.path.join('.') || '(raíz)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`src/data/menu.json no es válido:\n${details}`);
  }
}
