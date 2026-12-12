const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? "").replace(/\/+$/, "");

/**
 * Destinos reais dos atalhos de ajuda. O dominio lux-ai.com.br nao resolve
 * (NXDOMAIN, conferido em 2026-12-12), entao os links antigos nao abriam nada.
 */
export const HELP_DESTINATIONS = {
  site: "https://promobrindes.com.br/",
  supportEmail: "mailto:ti@promobrindes.com.br?subject=Suporte%20-%20Lux%20AI",
  errorEmail: "mailto:ti@promobrindes.com.br?subject=Erro%20na%20plataforma%20Lux%20AI",
  apiDocs: `${SUPABASE_URL}/functions/v1/public-api/openapi.json`,
} as const;
