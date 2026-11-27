/// <reference types="astro/client" />

declare module 'virtual:menu-data' {
  const data: import('./lib/menu/schema').MenuInput;
  export default data;
}

declare module 'virtual:business-data' {
  const data: import('./lib/business/schema').Business;
  export default data;
}

interface ImportMetaEnv {
  readonly PUBLIC_SUPABASE_URL?: string;
  readonly PUBLIC_SUPABASE_ANON_KEY?: string;
}
