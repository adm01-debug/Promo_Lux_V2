/**
 * Consulta do hist?rico do Or?culo, isolada do componente para permitir teste.
 *
 * A-183: o hist?rico ? do trabalho da equipe, n?o do navegador ? por isso a
 * leitura ? filtrada pela empresa ativa. Antes a consulta trazia as linhas de
 * todas as empresas em que o usu?rio ? membro.
 */

export interface HistoryRowLike {
  id: string;
  domain: string;
  linkedin_url: string | null;
  created_at: string;
  updated_at: string;
  status: string;
  decision_makers_count: number | null;
  error_message: string | null;
  duration_ms: number | null;
}

/** Cadeia m?nima do cliente Supabase usada aqui (facilita o teste). */
export interface HistoryQueryBuilder {
  select: (cols: string) => HistoryQueryBuilder;
  eq: (col: string, value: string) => HistoryQueryBuilder;
  order: (col: string, opts: { ascending: boolean }) => HistoryQueryBuilder;
  limit: (n: number) => PromiseLike<{ data: unknown; error: unknown }>;
}

export function consultarHistoricoLusha(
  tabela: (nome: string) => HistoryQueryBuilder,
  organizationId: string,
) {
  return tabela("lusha_dm_search_history")
    .select("*")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(200);
}
