/**
 * instagram-worker — consome instagram_scrape_queue e grava resultados/DLQ.
 *
 * Fluxo:
 *  1) claim_instagram_job(worker_id, batch_size) — reserva tarefas atomicamente.
 *  2) Para cada tarefa: chama HikerClient.fetch* correspondente.
 *  3) Insere linhas em instagram_scrape_results.
 *  4) Marca a tarefa como 'succeeded' OU:
 *       - reagenda com backoff exponencial se erro retryable e attempt < max_attempts;
 *       - senão marca 'dead' e grava em instagram_scrape_dead_letter.
 *
 * Invocação: POST vazio (agendado ou manual). Header opcional `x-worker-id`.
 * Não expõe payload sensível — retorna somente resumo.
 */
import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { corsPara } from "../_shared/cors.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { HikerClient, HikerError, computeBackoff } from "../_shared/hiker-client.ts";
import type { NormalizedInstagramItem } from "../_shared/apify-fixtures.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BATCH_SIZE = Number(Deno.env.get("INSTAGRAM_WORKER_BATCH") ?? 3);

function json(status: number, body: unknown, req?: Request) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...(req ? corsPara(req) : corsPara(new Request("https://local"))), "Content-Type": "application/json" },
  });
}

type Job = {
  id: string;
  organization_id: string;
  target_type: "profile" | "posts" | "hashtag" | "comments";
  target_value: string;
  params: Record<string, unknown> | null;
  attempt: number;
  max_attempts: number;
  trace_id: string;
};

async function runJob(client: HikerClient, job: Job): Promise<NormalizedInstagramItem[]> {
  const limit = Math.max(1, Math.min(1000, Number(job.params?.limit ?? 200)));
  switch (job.target_type) {
    case "profile": return (await client.fetchProfile(job.target_value)).items;
    case "posts": return (await client.fetchPosts(job.target_value, limit)).items;
    case "hashtag": return (await client.fetchHashtag(job.target_value, limit)).items;
    case "comments": return (await client.fetchComments(job.target_value, limit)).items;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });

  // Etapa 034: o worker consome credito pago (HikerAPI/Apify) e usava o client de
  // service_role sem nenhum portao. `verify_jwt = true` nao serve: a chave publica
  // do site e um JWT valido. Sem credencial de servico -> 401.
  if (!isCronAuthorized(req)) return json(401, { error: "unauthorized" }, req);

  const workerId = req.headers.get("x-worker-id") ?? `edge-${crypto.randomUUID().slice(0, 8)}`;
  const service = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
    auth: { persistSession: false },
  });

  // Reserva batch atomicamente
  const { data: jobs, error: claimErr } = await service.rpc("claim_instagram_job", {
    p_worker_id: workerId,
    p_batch_size: BATCH_SIZE,
  });
  if (claimErr) {
    logErro("instagram-worker", "claim_falhou", { motivo: claimErr instanceof Error ? claimErr.message : String(claimErr) });
    return respostaDeErro({
      status: 500, codigo: "claim_failed",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: claimErr.message, escopo: "instagram-worker",
    });
  }
  const claimed = (jobs ?? []) as Job[];
  if (!claimed.length) return json(200, { worker_id: workerId, processed: 0 }, req);

  const client = new HikerClient();
  const summary: Record<string, unknown>[] = [];

  for (const job of claimed) {
    const started = Date.now();
    try {
      const items = await runJob(client, job);

      if (items.length) {
        const rows = items.map((n) => ({
          queue_id: job.id,
          organization_id: job.organization_id,
          target_type: job.target_type,
          target_value: job.target_value,
          item_type: n.source_type,
          normalized: n,
          // Item 43: a coluna existia e ficava sempre nula, o que impedia
          // reprocessar a normalizacao sem pagar a API de novo. O que a Hiker
          // devolve e exatamente o item normalizado, entao ele vai inteiro.
          raw: n,
        }));
        const { error: insErr } = await service.from("instagram_scrape_results").insert(rows);
        if (insErr) throw new Error(`results_insert_failed: ${insErr.message}`);
      }

      await service
        .from("instagram_scrape_queue")
        .update({
          status: "succeeded",
          locked_at: null,
          locked_by: null,
          last_error: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", job.id);

      summary.push({
        queue_id: job.id,
        status: "succeeded",
        items: items.length,
        ms: Date.now() - started,
      });
    } catch (err) {
      const hiker = err instanceof HikerError ? err : null;
      const retryable = hiker ? hiker.retryable : true; // erros desconhecidos: retryable
      const attempt = job.attempt; // já foi incrementado pelo claim
      const canRetry = retryable && attempt < job.max_attempts;

      const errorMsg = (err as Error)?.message ?? String(err);
      const errorClass = hiker?.errorClass ?? "unknown";

      if (canRetry) {
        const backoffMs = computeBackoff(
          attempt,
          15_000,
          600_000,
          hiker?.retryAfterMs,
        );
        const nextRun = new Date(Date.now() + backoffMs).toISOString();

        // Etapa 170 (G17-4): TODA falha consome tentativa. A regra anterior
        // devolvia o contador ao valor de antes do claim quando o erro era de
        // infra (network/timeout), e o efeito pratico era teto nenhum: uma
        // tarefa que falha sempre por timeout ficava chamando a API paga em
        // circulo, sem nunca chegar a `dead` nem acionar alerta de DLQ. O
        // backoff exponencial (`computeBackoff`) ja absorve instabilidade
        // transitoria sem precisar queimar o teto; se o alvo voltar antes de
        // esgotar `max_attempts`, a tarefa termina normalmente.
        await service
          .from("instagram_scrape_queue")
          .update({
            status: "queued",
            locked_at: null,
            locked_by: null,
            next_run_at: nextRun,
            attempt,
            last_error: `[${errorClass}] ${errorMsg}`.slice(0, 1000),
            updated_at: new Date().toISOString(),
          })
          .eq("id", job.id);
        summary.push({
          queue_id: job.id,
          status: "retry",
          attempt,
          attempt_consumed: true,
          next_run_at: nextRun,
          error_class: errorClass,
        });
      } else {

        await service
          .from("instagram_scrape_queue")
          .update({
            status: "dead",
            locked_at: null,
            locked_by: null,
            last_error: `[${errorClass}] ${errorMsg}`.slice(0, 1000),
            updated_at: new Date().toISOString(),
          })
          .eq("id", job.id);
        await service.from("instagram_scrape_dead_letter").insert({
          queue_id: job.id,
          organization_id: job.organization_id,
          target_type: job.target_type,
          target_value: job.target_value,
          params: job.params,
          attempts: attempt,
          last_error: errorMsg.slice(0, 2000),
          error_class: errorClass,
        });
        summary.push({
          queue_id: job.id,
          status: "dead",
          attempt,
          error_class: errorClass,
        });
      }
    }
  }

  return json(200, {
    worker_id: workerId,
    processed: claimed.length,
    results: summary,
  });
});
