/**
 * Quem o cron `run-scheduled` deve executar agora.
 *
 * Fica fora do `index.ts` para poder ser testado sem subir o servidor: a
 * janela de espera (`config.schedule_minutes`) e a paginacao sao a regra de
 * negocio do agendador, nao detalhe de infraestrutura.
 */
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

/** Sem `schedule_minutes` no config, o workflow ativo roda a cada 6 horas. */
export const JANELA_PADRAO_MINUTOS = 360;
export const TAMANHO_DA_PAGINA = 200;
/** Teto de leitura (4000 workflows ativos) para uma execucao do cron nao varrer a tabela sem fim. */
export const MAX_PAGINAS = 20;

export type WorkflowAgendavel = {
  id: string;
  name: string | null;
  organization_id: string;
  user_id: string;
  config: unknown;
  last_run_at: string | null;
};

/**
 * Janela entre execucoes em milissegundos. `null` = workflow manual
 * (`schedule_minutes: 0`), que so roda pelo botao "Executar Agora".
 */
export function janelaDoWorkflow(configDoWorkflow: unknown): number | null {
  const cfg = (configDoWorkflow ?? {}) as { schedule_minutes?: unknown };
  const minutos = Number(cfg.schedule_minutes);
  if (!Number.isFinite(minutos)) return JANELA_PADRAO_MINUTOS * 60_000;
  if (minutos === 0) return null;
  return (minutos >= 15 ? minutos : JANELA_PADRAO_MINUTOS) * 60_000;
}

export function deveRodarAgora(
  workflow: { config: unknown; last_run_at: string | null },
  agora: number,
): boolean {
  const janela = janelaDoWorkflow(workflow.config);
  if (janela === null) return false;
  if (!workflow.last_run_at) return true;
  return agora - new Date(workflow.last_run_at).getTime() >= janela;
}

/**
 * Workflows `active` fora da janela de espera, em ordem de mais atrasado.
 *
 * A janela e filtrada em memoria, entao a leitura e paginada: limitar a query
 * antes de filtrar escondia workflows antigos atras dos mais antigos ja
 * vencidos (item 22 da reverificacao de 05/12).
 */
export async function workflowsProntosParaAgenda(
  supabase: SupabaseClient,
  limite: number,
  agora: number = Date.now(),
): Promise<WorkflowAgendavel[]> {
  const prontos: WorkflowAgendavel[] = [];

  for (let pagina = 0; pagina < MAX_PAGINAS && prontos.length < limite; pagina++) {
    const inicio = pagina * TAMANHO_DA_PAGINA;
    const { data, error } = await supabase
      .from("workflows")
      .select("id, name, organization_id, user_id, config, last_run_at")
      .eq("status", "active")
      .is("deleted_at", null)
      // `id` desempata para a paginacao nao repetir nem pular linhas.
      .order("last_run_at", { ascending: true, nullsFirst: true })
      .order("id", { ascending: true })
      .range(inicio, inicio + TAMANHO_DA_PAGINA - 1);
    if (error) throw error;

    const linhas = (data ?? []) as unknown as WorkflowAgendavel[];
    for (const w of linhas) {
      if (deveRodarAgora(w, agora)) prontos.push(w);
      if (prontos.length >= limite) break;
    }
    if (linhas.length < TAMANHO_DA_PAGINA) break;
  }

  return prontos;
}