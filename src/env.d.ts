/// <reference types="astro/client" />

declare module 'virtual:menu-data' {
  const data: import('./lib/menu/schema').MenuInput;
  export default data;
}

interface ImportMetaEnv {
  readonly PUBLIC_SUPABASE_URL?: string;
  readonly PUBLIC_SUPABASE_ANON_KEY?: string;
}
