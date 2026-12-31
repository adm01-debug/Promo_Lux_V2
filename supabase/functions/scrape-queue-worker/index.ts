import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { isTransientFailure } from "../_shared/retry-classification.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import {
  checkCircuitBreaker,
  reportFailure,
  reportSuccess,
} from "../_shared/circuit-breaker.ts";
import {
  buildOmkarCreateTaskBody,
  OMKAR_ROUTES,
  type LuxScrapeConfig,
} from "../_shared/omkar-gmaps-config.ts";
import { fetchPlacesComTeto } from "../_shared/places-orcamento.ts";
import { criadorDeRegistroDeUso } from "../_shared/places-usage.ts";
import { podeGravar, type ScrapeJobStatus } from "../_shared/domain/scrape-job-machine.ts";
import { corsPara } from "../_shared/cors.ts";
import {
  loadIpcCriteria,
  saveScrapeResults,
} from "../_shared/scrape-results-save.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logEstruturado } from "../_shared/log-estruturado.ts";


/** Serviço externo protegido pelo circuit breaker. */
const CIRCUIT_SERVICE = "gmaps";
/** Espera (s) ao adiar uma tarefa com o circuito aberto. */
const DEFER_DELAY_SECS = 60;

/**
 * scrape-queue-worker
 * -------------------
 * Consumidor da fila de scraping. Reserva tarefas devidas (claim_scrape_tasks),
 * executa a criação do job na API externa do GMaps e reporta o resultado:
 *  - sucesso            -> complete_scrape_task
 *  - erro transitório   -> fail_scrape_task(transient=true)  => backoff exponencial
 *  - erro permanente    -> fail_scrape_task(transient=false) => dead-letter imediato
 *
 * Projetado para ser chamado periodicamente por cron (pg_cron + pg_net).
 */

const GMAPS_API_BASE = "https://gmaps.atomicabr.com.br/api/v1";
// Provedor de scraping: "gosom" (padrão, contrato histórico) ou "omkar"
// (omkarcloud/google-maps-scraper via Botasaurus Desktop API).
const GMAPS_PROVIDER = (Deno.env.get("GMAPS_PROVIDER") ?? "gosom").toLowerCase();
const OMKAR_BASE_URL = (Deno.env.get("GMAPS_OMKAR_BASE_URL") ?? "").replace(/\/+$/, "");
const OMKAR_API_KEY = Deno.env.get("GMAPS_OMKAR_API_KEY") ?? "";

// Melhoria #2: batch dobrado (5→10) com paralelismo controlado em chunks
// de 3 para evitar thundering herd contra o provedor externo.
const BATCH_SIZE = 10;
const PARALLEL_CHUNK = 3;
const WORKER_ID = `worker-${crypto.randomUUID().slice(0, 8)}`;

function log(level: "info" | "warn" | "error", msg: string, data?: Record<string, unknown>) {
  logEstruturado("scrape-queue-worker", level, msg, { worker: WORKER_ID, ...data });
}

// Melhoria #8: propaga trace_id do payload/job em todos os logs estruturados
function traceOf(task: { payload?: Record<string, unknown>; scrape_job_id?: string | null }): string | null {
  return (task.payload?.trace_id as string | undefined) ?? null;
}

/**
 * Grava um log de auditoria detalhado da execução (job, tenant, etapa, causa).
 * Nunca deixa uma falha de auditoria derrubar o processamento da tarefa.
 */
async function audit(
  supabase: ReturnType<typeof createClient>,
  task: QueueTask,
  fields: Record<string, unknown>,
): Promise<void> {
  try {
    await supabase.rpc("log_automation_event", {
      _organization_id: task.organization_id,
      _source: task.source ?? "gmaps",
      _scrape_job_id: task.scrape_job_id,
      _queue_task_id: task.id,
      _worker_id: WORKER_ID,
      _correlation_id: task.id,
      _max_attempts: task.max_attempts,
      _step_name: "scrape.create_job",
      ...fields,
    });
  } catch (e) {
    log("warn", "audit_log_failed", { task_id: task.id, error: (e as Error).message });
  }
}

/** Classifica se um erro deve ser retentado (transitório) ou não (permanente). */
function isTransient(status: number | null): boolean {
  return isTransientFailure(status);
}

/**
 * Conclui a tarefa usando a Places API quando o scraper externo falhou.
 *
 * Sem isso, um scraper fora do ar transforma toda tarefa em dead-letter e a
 * extracao de empresas para de vez. A Places API entrega o mesmo tipo de dado,
 * entao gravamos as empresas obtidas e marcamos o job como concluido com a
 * contagem real.
 *
 * Retorna `true` quando assumiu a tarefa (o chamador nao deve falhar).
 */
async function completeWithPlacesFallback(
  supabase: ReturnType<typeof createClient>,
  task: QueueTask,
  cfg: Record<string, unknown>,
  attempt: number,
  startedAt: number,
  reason: string,
): Promise<boolean> {
  const keywords = Array.isArray(cfg.keywords) ? (cfg.keywords as string[]) : [];
  if (!keywords.length) return false;

  // E063 / O23-teto-places: o teto unico da Places API (240/h por
  // organizacao) e conferido antes da consulta paga. Estourou: a tarefa volta
  // para nova tentativa (transitoria, backoff) sem chamar a Places API.
  const consulta = await fetchPlacesComTeto(supabase, {
    organizationId: task.organization_id,
    userId: task.user_id,
    keywords,
    maxResults: 20,
    lang: (cfg.lang as string) ?? "pt-BR",
    region: "br",
    onConsulta: criadorDeRegistroDeUso(supabase, task.organization_id),
  });
  if (consulta.recusado) {
    log("warn", "places_fallback_teto_atingido", {
      task_id: task.id,
      status: consulta.recusado.status,
      current_count: consulta.recusado.currentCount,
      limit: consulta.recusado.limit,
    });
    return false;
  }
  const rows = consulta.linhas;
  if (!rows?.length) return false;

  // G16-1: a contingencia tem de GRAVAR o que obteve. Antes o job era concluido
  // com `results_count` preenchido e nenhuma empresa entrava: o usuario via
  // "20 resultados" no job e a lista de empresas vazia, sem erro nenhum.
  const { saved } = await saveScrapeResults(supabase, {
    organizationId: task.organization_id,
    userId: task.user_id,
    jobId: task.scrape_job_id,
    rows,
    ipcCriteria: await loadIpcCriteria(supabase, task.user_id),
    onRowError: (error, name) =>
      log("warn", "company_upsert_failed", {
        task_id: task.id,
        error: error.message,
        name,
      }),
  });
  // Sem gravar nada a tarefa NAO esta concluida: devolve false para o chamador
  // seguir para retry/dead-letter em vez de perder o resultado.
  if (saved === 0) {
    log("warn", "places_fallback_sem_gravacao", {
      task_id: task.id,
      results: rows.length,
    });
    return false;
  }

  const externalId = `places:${task.scrape_job_id ?? task.id}`;
  if (task.scrape_job_id && await transicaoDoJobPermitida(supabase, task.scrape_job_id, "COMPLETE")) {
    await supabase.from("scrape_jobs")
      .update({
        external_id: externalId,
        status: "completed",
        results_count: saved,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", task.scrape_job_id);
  }
  await supabase.rpc("complete_scrape_task", { _id: task.id });
  await audit(supabase, task, {
    _phase: "complete",
    _status: "succeeded",
    _level: "warn",
    _message: "Resultados obtidos via Places API (fallback) porque o provedor externo falhou",
    _failure_reason: reason,
    _attempt: attempt,
    _duration_ms: Math.round(performance.now() - startedAt),
    _metadata: { fallback: "places_api", results: saved, external_id: externalId },
  });
  log("warn", "task_completed_via_places_fallback", { task_id: task.id, reason, results: saved });
  return true;
}

/**
 * Item 57: a maquina de estados de `scrape_jobs` existia e ninguem usava, entao
 * o worker gravava qualquer status. Aqui o job so sai do estado se a transicao
 * for legal; estado ilegivel (job apagado) deixa seguir como antes.
 */
async function transicaoDoJobPermitida(
  supabase: ReturnType<typeof createClient>,
  jobId: string,
  evento: "START" | "COMPLETE",
): Promise<boolean> {
  const { data } = await supabase.from("scrape_jobs").select("status").eq("id", jobId).maybeSingle();
  const atual = (data as { status?: string } | null)?.status as ScrapeJobStatus | undefined;
  if (!atual) return true;
  const ok = podeGravar(atual, evento);
  if (!ok) log("warn", "job_transicao_recusada", { job_id: jobId, de: atual, evento });
  return ok;
}

interface QueueTask {
  id: string;
  organization_id: string;
  user_id: string;
  scrape_job_id: string | null;
  source: string;
  payload: Record<string, unknown>;
  attempts: number;
  max_attempts: number;
}

async function processTask(supabase: ReturnType<typeof createClient>, task: QueueTask, chaosOn = false): Promise<void> {
  const cfg = (task.payload ?? {}) as Record<string, unknown>;
  const startedAt = performance.now();
  const attempt = task.attempts + 1;

  // Chaos Engineering: injeta falha sintética em 1% das tasks quando habilitado
  // via feature flag global `chaos_scrape_enabled`. Cria pressão realista sobre
  // retry/backoff/DLQ em produção sem comprometer o SLA agregado.
  if (chaosOn && Math.random() < 0.01) {
    const modes = [
      { status: 429, msg: "chaos: rate_limit sintetico" },
      { status: 503, msg: "chaos: unavailable sintetico" },
      { status: null, msg: "chaos: timeout sintetico" },
    ];
    const mode = modes[Math.floor(Math.random() * modes.length)];
    const transient = true;
    const result = await supabase.rpc("fail_scrape_task", { _id: task.id, _error: mode.msg, _transient: transient });
    await audit(supabase, task, {
      _phase: result.data === "dead" ? "dead_letter" : "retry",
      _status: result.data === "dead" ? "dead" : "retrying",
      _level: "warn",
      _message: mode.msg,
      _failure_reason: "chaos_synthetic",
      _http_status: mode.status,
      _transient: transient,
      _attempt: attempt,
      _duration_ms: Math.round(performance.now() - startedAt),
      _metadata: { chaos: true },
    });
    log("warn", "task_chaos_injected", { task_id: task.id, mode: mode.msg });
    return;
  }

  await audit(supabase, task, {
    _phase: "execute",
    _status: "started",
    _level: "info",
    _message: "Tarefa de scraping iniciada",
    _attempt: attempt,
    _metadata: { keywords: cfg.keywords ?? null, name: cfg.name ?? null },
  });

  if (task.scrape_job_id && await transicaoDoJobPermitida(supabase, task.scrape_job_id, "START")) {
    await supabase.from("scrape_jobs")
      .update({ status: "running", started_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", task.scrape_job_id);
  }

  // Seleção de provedor. O contrato histórico é o do gosom (payload plano);
  // com GMAPS_PROVIDER=omkar traduzimos a mesma config para o contrato de task
  // do omkarcloud/google-maps-scraper (Botasaurus Desktop API).
  const useOmkar = GMAPS_PROVIDER === "omkar";
  if (useOmkar && !OMKAR_BASE_URL) {
    // Erro de configuração é permanente: retentar só encheria a DLQ.
    await supabase.rpc("fail_scrape_task", {
      _id: task.id,
      _error: "config_error: GMAPS_OMKAR_BASE_URL ausente",
      _transient: false,
    });
    await audit(supabase, task, {
      _phase: "dead_letter",
      _status: "dead",
      _level: "error",
      _message: "Provedor omkar selecionado sem GMAPS_OMKAR_BASE_URL configurada",
      _failure_reason: "missing_provider_base_url",
      _transient: false,
      _attempt: attempt,
    });
    return;
  }

  const endpoint = useOmkar
    ? `${OMKAR_BASE_URL}${OMKAR_ROUTES.createTaskAsync}`
    : `${GMAPS_API_BASE}/jobs`;

  let requestBody: unknown;
  if (useOmkar) {
    const mapped = buildOmkarCreateTaskBody(cfg as LuxScrapeConfig, {
      apiKey: OMKAR_API_KEY,
    });
    requestBody = mapped.body;
    if (mapped.unsupported.length || mapped.warnings.length) {
      log("warn", "omkar_config_gap", {
        task_id: task.id,
        trace_id: traceOf(task),
        unsupported: mapped.unsupported,
        warnings: mapped.warnings,
      });
    }
  } else {
    requestBody = {
      name: cfg.name,
      keywords: cfg.keywords,
      lang: cfg.lang,
      zoom: cfg.zoom,
      lat: cfg.lat,
      lon: cfg.lon,
      fast_mode: cfg.fast_mode,
      radius: cfg.radius,
      depth: cfg.depth,
      email: cfg.email,
      max_time: cfg.max_time,
      proxies: cfg.proxies,
    };
  }

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(15000),
    });

  } catch (err) {
    // Rede/timeout => transitório. Sinaliza o circuit breaker (saúde do provedor).
    await reportFailure(supabase, CIRCUIT_SERVICE).catch(() => {});
    // Fallback: com o scraper externo fora do ar, retentar só enche a DLQ.
    // A Places API entrega o mesmo dado, então concluímos a tarefa.
    if (!useOmkar && await completeWithPlacesFallback(supabase, task, cfg, attempt, startedAt, (err as Error).message)) return;
    const message = `network_error: ${(err as Error).message}`;
    const result = await supabase.rpc("fail_scrape_task", { _id: task.id, _error: message, _transient: true });
    const dead = result.data === "dead";
    await audit(supabase, task, {
      _phase: dead ? "dead_letter" : "retry",
      _status: dead ? "dead" : "retrying",
      _level: "error",
      _message: "Falha de rede ao criar job no provedor externo",
      _failure_reason: "network_error",
      _error_detail: (err as Error).message,
      _transient: true,
      _attempt: attempt,
      _duration_ms: Math.round(performance.now() - startedAt),
    });
    log("warn", "task_transient_network_fail", { task_id: task.id, attempts: attempt, next: result.data });
    return;
  }

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    const transient = isTransient(res.status);
    // Fallback: provedor fora do ar (5xx/429) nao deve virar dead-letter enquanto
    // a Places API puder entregar os resultados da mesma busca.
    if (transient && !useOmkar && await completeWithPlacesFallback(supabase, task, cfg, attempt, startedAt, `http_${res.status}`)) return;
    // Só falhas transitórias (5xx/429/timeout) indicam degradação do provedor.
    // 4xx é erro do payload do cliente — não deve abrir o circuito.
    if (transient) await reportFailure(supabase, CIRCUIT_SERVICE).catch(() => {});
    const message = `http_${res.status}: ${bodyText.slice(0, 500)}`;
    const result = await supabase.rpc("fail_scrape_task", { _id: task.id, _error: message, _transient: transient });
    const dead = result.data === "dead";
    await audit(supabase, task, {
      _phase: dead ? "dead_letter" : "retry",
      _status: dead ? "dead" : "retrying",
      _level: "error",
      _message: `Provedor externo respondeu HTTP ${res.status}`,
      _failure_reason: `http_${res.status}`,
      _error_detail: bodyText.slice(0, 1000),
      _http_status: res.status,
      _transient: transient,
      _attempt: attempt,
      _duration_ms: Math.round(performance.now() - startedAt),
    });
    log("warn", "task_http_fail", { task_id: task.id, status: res.status, transient, outcome: result.data });
    return;
  }

  // Provedor respondeu com sucesso → fecha o circuito.
  await reportSuccess(supabase, CIRCUIT_SERVICE).catch(() => {});

  // Etapa 176 (G18-3): HTTP 200 sem id nao e' sucesso. Antes a tarefa era dada
  // como concluida com external_id nulo e o job ficava "running" para sempre,
  // sem nada no provedor para rastrear.
  const data = await res.json().catch(() => ({}));
  const externalId = (data?.id ?? data?.ID ?? null) as string | null;
  if (!externalId) {
    if (!useOmkar && await completeWithPlacesFallback(supabase, task, cfg, attempt, startedAt, "resposta_sem_id")) return;
    const message = `provider_sem_id: ${JSON.stringify(data).slice(0, 500)}`;
    const result = await supabase.rpc("fail_scrape_task", { _id: task.id, _error: message, _transient: true });
    const dead = result.data === "dead";
    await audit(supabase, task, {
      _phase: dead ? "dead_letter" : "retry",
      _status: dead ? "dead" : "retrying",
      _level: "error",
      _message: "Provedor respondeu sucesso sem id do job",
      _failure_reason: "provider_sem_id",
      _error_detail: JSON.stringify(data).slice(0, 1000),
      _transient: true,
      _attempt: attempt,
      _duration_ms: Math.round(performance.now() - startedAt),
    });
    log("warn", "task_provider_no_id", { task_id: task.id, attempts: attempt, next: result.data });
    return;
  }

  // Sucesso: registra external_id no job vinculado.
  if (task.scrape_job_id) {
    await supabase.from("scrape_jobs")
      .update({ external_id: externalId, status: "running", updated_at: new Date().toISOString() })
      .eq("id", task.scrape_job_id);
  }
  await supabase.rpc("complete_scrape_task", { _id: task.id });
  await audit(supabase, task, {
    _phase: "complete",
    _status: "succeeded",
    _level: "info",
    _message: "Job de scraping criado com sucesso no provedor externo",
    _attempt: attempt,
    _duration_ms: Math.round(performance.now() - startedAt),
    _metadata: { external_id: externalId },
  });
  log("info", "task_succeeded", { task_id: task.id, external_id: externalId });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });

  if (!isCronAuthorized(req)) {
    return new Response(JSON.stringify({ ok: false, error: "unauthorized" }), {
      status: 401,
      headers: { ...corsPara(req), "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  const start = performance.now();
  const WORKER_NAME = "scrape-queue-worker";
  try {
    // Melhoria #1: Adaptive polling — evita trabalho quando a fila está
    // vazia recorrentemente (backoff exponencial 20s→300s no banco).
    const { data: shouldRun } = await supabase.rpc("worker_should_run", { _worker: WORKER_NAME });
    if (shouldRun === false) {
      return new Response(
        JSON.stringify({ skipped: true, reason: "adaptive_backoff", duration_ms: Math.round(performance.now() - start) }),
        { headers: { ...corsPara(req), "Content-Type": "application/json" } },
      );
    }

    const { data: tasks, error } = await supabase.rpc("claim_scrape_tasks", {
      _limit: BATCH_SIZE,
      _worker: WORKER_ID,
    });
    if (error) throw error;

    const claimed = (tasks ?? []) as QueueTask[];
    // Registra tamanho do lote — dispara backoff se vazio, reseta se houver trabalho.
    try {
      await supabase.rpc("worker_report_batch", { _worker: WORKER_NAME, _size: claimed.length });
    } catch (_e) {
      log("warn", "worker_report_batch_failed");
    }
    log("info", "batch_claimed", { count: claimed.length });

    // Circuit breaker: se o provedor está em outage (circuito aberto), NÃO
    // despacha — adia as tarefas sem gastar tentativa, evitando inundar a DLQ.
    const circuitClosed = await checkCircuitBreaker(supabase, CIRCUIT_SERVICE).catch(() => true);
    if (!circuitClosed && claimed.length > 0) {
      for (const t of claimed) {
        try {
          await supabase.rpc("defer_scrape_task", {
            _id: t.id,
            _delay_secs: DEFER_DELAY_SECS,
            _reason: "circuit_open",
          });
        } catch (_e) {
          log("warn", "defer_scrape_task_failed", { task_id: t.id });
        }
        await audit(supabase, t, {
          _phase: "deferred",
          _status: "deferred",
          _level: "warn",
          _message: "Circuito aberto (provedor em outage) — tarefa adiada sem consumir tentativa",
          _failure_reason: "circuit_open",
          _attempt: t.attempts,
        }).catch(() => {});
      }
      log("warn", "circuit_open_deferred", { count: claimed.length, delay_secs: DEFER_DELAY_SECS });
      return new Response(
        JSON.stringify({ deferred: claimed.length, reason: "circuit_open", duration_ms: Math.round(performance.now() - start) }),
        { headers: { ...corsPara(req), "Content-Type": "application/json" } },
      );
    }

    // Chaos: lê feature flag global (organization_id NULL) uma vez por batch.
    const { data: chaosFlag } = await supabase
      .from("feature_flags")
      .select("is_enabled")
      .eq("flag_key", "chaos_scrape_enabled")
      .is("organization_id", null)
      .maybeSingle();
    const chaosOn = chaosFlag?.is_enabled === true;

    // Melhoria #2: processa em chunks paralelos (PARALLEL_CHUNK) — evita
    // enviar 10 requests simultâneos ao provedor mas dobra o throughput vs. serial.
    const results: PromiseSettledResult<void>[] = [];
    for (let i = 0; i < claimed.length; i += PARALLEL_CHUNK) {
      const chunk = claimed.slice(i, i + PARALLEL_CHUNK);
      const settled = await Promise.allSettled(chunk.map((t) => processTask(supabase, t, chaosOn)));
      results.push(...settled);
    }
    const failed = results.filter((r) => r.status === "rejected").length;

    // Salvaguarda: se processTask lançar antes de reportar, marca como falha transitória.
    for (let i = 0; i < results.length; i++) {
      if (results[i].status === "rejected") {
        const reason = (results[i] as PromiseRejectedResult).reason;
        const outcome = await supabase.rpc("fail_scrape_task", {
          _id: claimed[i].id,
          _error: `worker_exception: ${String(reason).slice(0, 500)}`,
          _transient: true,
        });
        const dead = outcome.data === "dead";
        await audit(supabase, claimed[i], {
          _phase: dead ? "dead_letter" : "retry",
          _status: dead ? "dead" : "retrying",
          _level: "error",
          _message: "Exceção inesperada no worker durante o processamento",
          _failure_reason: "worker_exception",
          _error_detail: String(reason).slice(0, 1000),
          _transient: true,
          _attempt: claimed[i].attempts + 1,
        });
      }
    }

    return new Response(
      JSON.stringify({
        processed: claimed.length,
        failed_unexpectedly: failed,
        duration_ms: Math.round(performance.now() - start),
      }),
      { headers: { ...corsPara(req), "Content-Type": "application/json" } },
    );
  } catch (err) {
    log("error", "worker_error", { error: (err as Error).message });
    return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: (err as Error).message, escopo: "scrape-queue-worker",
    });;
  }
});
