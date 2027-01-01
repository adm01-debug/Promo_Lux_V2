/**
 * E039 (A-087): acoes de executacao do Monitoramento.
 *
 * Antes o botao da tela so gravava `status` na tabela `scrape_jobs`. A busca
 * continuava rodando no provedor (cancelar nao interrompia nada) e o "tentar
 * de novo" virava uma linha `pending` que nenhum worker pegaria, porque o
 * `scrape-queue-worker` so le `scrape_queue`. Aqui ficam as duas operacoes no
 * mesmo lugar, para o Monitoramento e o detalhe da execucao nao divergirem.
 */
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { gmapsApi } from "@/lib/api/gmaps";
import { supabase } from "@/integrations/supabase/client";

/** Fonte cujo cancelamento chega ao provedor pelo `gmaps-proxy?action=cancel`. */
export const FONTE_COM_CANCELAMENTO_REMOTO = "gmaps";

export type ExecucaoCancelavel = {
  id: string;
  status?: string | null;
  source?: string | null;
  external_id?: string | null;
};

/** Fonte que o worker de fila sabe reexecutar (`scrape-queue-worker`, `source = gmaps`). */
export function podeTentarDeNovo(
  job: Pick<ExecucaoCancelavel, "source">,
): boolean {
  return job.source === FONTE_COM_CANCELAMENTO_REMOTO;
}

/**
 * Interrompe a busca no provedor e depois marca `cancelled` no banco.
 *
 * A ordem importa: se a marcacao local viesse primeiro e o proxy falhasse, a
 * tela diria "cancelado" com a busca ainda rodando — o defeito original.
 * O proxy tambem grava `cancelled`; o update seguinte e idempotente e cobre
 * as fontes que nao tem chamada remota.
 */
export async function cancelarExecucao(job: ExecucaoCancelavel): Promise<void> {
  if (job.source === FONTE_COM_CANCELAMENTO_REMOTO && job.external_id) {
    await gmapsApi.cancelJob(job.id);
    return;
  }
  const { data, error } = await db
    .from("scrape_jobs")
    .update({ status: "cancelled", error_message: "Cancelado pelo usuário" })
    .eq("id", job.id)
    .select("id");
  if (error) throw error;
  exigirLinhaGravada(data, "Sem permissão para cancelar esta execução.");
}

/**
 * Reenfileira a execucao para o worker.
 *
 * O `claim_scrape_tasks` so reserva itens com `status = 'queued'` e
 * `next_run_at <= now()`, entao o item entra em `queued` com `next_run_at`
 * no passado — qualquer espera faria o botao "tentar de novo" parecer morto.
 * `user_id` identifica quem pediu a nova tentativa (a coluna e obrigatoria).
 */
export async function tentarExecucaoDeNovo(
  job: ExecucaoCancelavel,
  usuarioId: string,
  organizacaoId?: string | null,
): Promise<void> {
  if (!podeTentarDeNovo(job)) {
    throw new Error("Esta fonte não permite tentar de novo pela tela.");
  }
  // E038 (A-087): quando a busca tem fornecedor externo, o reenfileiramento e
  // do servidor — la o `external_id` antigo e limpo e o papel do chamador e
  // revalidado (o update direto aqui deixava o `external_id` de uma busca que
  // ja nao existe mais). Sem `external_id`, o caminho local abaixo continua.
  if (job.source === FONTE_COM_CANCELAMENTO_REMOTO && job.external_id) {
    await gmapsApi.retryJob(job.id);
    return;
  }

  const orgId = organizacaoId ?? getActiveOrgId();
  if (!orgId)
    throw new Error("Nenhuma organização ativa para reenfileirar a execução.");

  const { data: atual, error: erroJob } = await db
    .from("scrape_jobs")
    .select("id, config")
    .eq("id", job.id)
    .single();
  if (erroJob) throw erroJob;

  const { error: erroFila } = await db.from("scrape_queue").insert({
    organization_id: orgId,
    user_id: usuarioId,
    scrape_job_id: job.id,
    source: FONTE_COM_CANCELAMENTO_REMOTO,
    payload: { retry: true, config: atual?.config ?? null },
    status: "queued",
    attempts: 0,
    next_run_at: new Date().toISOString(),
  });
  if (erroFila) throw erroFila;

  const { data, error } = await db
    .from("scrape_jobs")
    .update({
      status: "pending",
      error_message: null,
      started_at: null,
      completed_at: null,
    })
    .eq("id", job.id)
    .select("id");
  if (error) throw error;
  exigirLinhaGravada(data, "Sem permissão para alterar esta execução.");

  // Acorda o worker em vez de esperar o proximo ciclo; se ele demorar, o item
  // continua na fila e o agendamento pega — por isso a falha aqui nao e fatal.
  void supabase.functions
    .invoke("scrape-queue-worker", { body: { reason: "retry-manual" } })
    .catch(() => undefined);
}
