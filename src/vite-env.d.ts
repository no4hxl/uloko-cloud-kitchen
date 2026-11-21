/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_WHATSAPP_PHONE?: string;
  readonly VITE_RESTAURANT_NAME?: string;
  readonly VITE_DEFAULT_ESTIMATED_TIME?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
