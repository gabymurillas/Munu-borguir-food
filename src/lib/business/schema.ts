import { z } from 'zod';

/** Datos del negocio editables desde el panel (tabla business_settings). */
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora en formato HH:MM');

export const businessSchema = z.object({
  whatsapp: z.string().regex(/^\d{10,15}$/, 'Número con código de país, solo dígitos'),
  opens: time,
  closes: time,
  /** ISO 8601: 1 = lunes … 7 = domingo. */
  openDays: z.array(z.number().int().min(1).max(7)).min(1).max(7),
  address: z.object({
    label: z.string().min(1),
    street: z.string(),
    locality: z.string(),
    region: z.string(),
  }),
  pagoMovil: z.object({
    bank: z.string().min(1),
    bankCode: z.string().regex(/^\d{4}$/),
    phone: z.string().regex(/^\d{10,11}$/),
    idNumber: z.string().min(5),
  }),
});

export type Business = z.infer<typeof businessSchema>;

export function assertValidBusiness(data: unknown): asserts data is Business {
  const result = businessSchema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues
      .map((i) => `  • ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Los datos del negocio no son válidos:\n${details}`);
  }
}
