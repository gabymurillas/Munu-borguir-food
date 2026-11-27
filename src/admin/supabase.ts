import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.PUBLIC_SUPABASE_URL;
const anonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

/** true si el sitio se compiló con las credenciales de Supabase. */
export const isConfigured = Boolean(url && anonKey);

/**
 * Cliente de Supabase del panel. La clave `anon` es pública por diseño: lo que protege los
 * datos son las políticas RLS de supabase/migrations (solo los admins pueden escribir).
 */
export const supabase: SupabaseClient = createClient(
  url ?? 'http://localhost',
  anonKey ?? 'missing',
  {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  },
);
