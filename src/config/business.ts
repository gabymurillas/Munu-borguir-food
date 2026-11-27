import data from 'virtual:business-data';
import { formatDays, formatHours } from '@/lib/business/format';

/**
 * Datos del negocio vigentes: los edita el dueño en /admin → Datos del negocio y se leen en
 * build (ver src/lib/menu/load.ts). En desarrollo sin Supabase salen de src/data/business.json.
 */
export const business = {
  ...data,
  hoursLabel: formatHours(data.opens, data.closes),
  daysLabel: formatDays(data.openDays),
};
