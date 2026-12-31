/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
  readonly VITE_SUPABASE_PROJECT_ID: string;
  /** Opcional: liga a verificação antirrobô do login (src/lib/turnstile.ts). */
  readonly VITE_TURNSTILE_SITE_KEY?: string;
  /**
   * E090: telas que podem gerar planilha, separadas por vírgula. Vazio (o
   * padrão) significa exportação desligada em todo o sistema.
   */
  readonly VITE_TELAS_EXPORTACAO_LIBERADAS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
