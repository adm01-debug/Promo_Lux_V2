import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import {
  createClient,
  type SupabaseClient,
} from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { traceIdDaRequisicao } from "../_shared/log-estruturado.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { sanitizeCell } from "../_shared/csv.ts";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import {
  checkFunctionRateLimit,
  type FunctionRateLimitDecision,
  rateLimitResponseBody,
} from "../_shared/org-function-rate-limit.ts";
import { fetchPlacesComTeto } from "../_shared/places-orcamento.ts";

/**
 * Circuit Breaker State
 */
const CB_THRESHOLD = 5; // 5 falhas em 1 min
const CB_RESET_TIMEOUT = 60000; // 1 minuto
let failureCount = 0;
let lastFailureTime = 0;
let cbOpen = false;

function isCircuitOpen(): boolean {
  if (cbOpen) {
    if (Date.now() - lastFailureTime > CB_RESET_TIMEOUT) {
      cbOpen = false;
      failureCount = 0;
      return false;
    }
    return true;
  }
  return false;
}

function recordFailure() {
  const now = Date.now();
  if (now - lastFailureTime > CB_RESET_TIMEOUT) {
    failureCount = 1;
  } else {
    failureCount++;
  }
  lastFailureTime = now;
  if (failureCount >= CB_THRESHOLD) {
    cbOpen = true;
  }
}

import { z } from "https://esm.sh/zod@3.23.8";
import { validarCorpo, validarValor } from "../_shared/contrato.ts";
import {
  CorpoCriarJob,
  CorpoGeocode,
  CorpoSyncResults,
  ParametrosAcao,
  ParametrosExport,
  ParametrosId,
} from "./schema.ts";
import {
  checkCircuitBreaker,
  reportFailure,
  reportSuccess,
} from "../_shared/circuit-breaker.ts";
import {
  createTraceparent,
  getTraceparent,
  parseTraceparent,
} from "../_shared/tracing.ts";
import { parseCsv, type RawGmapsRow } from "../_shared/gmaps-mapper.ts";
import { criadorDeRegistroDeUso } from "../_shared/places-usage.ts";
import { getUserOrgIds } from "../_shared/org-membership.ts";
import { filtrarPorPreferencia } from "../_shared/notification-preferences.ts";
import {
  loadIpcCriteria,
  saveScrapeResults,
} from "../_shared/scrape-results-save.ts";
import { CABECALHOS_SDK } from "../_shared/cors.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { podeGravar, type ScrapeJobStatus } from "../_shared/domain/scrape-job-machine.ts";
import { hasMinRole } from "../_shared/role-rank.ts";

/**
 * Papel do chamador na organizacao do job.
 *
 * O client deste arquivo e service_role: RLS nao filtra nada, entao toda acao
 * que muda estado revalida o papel aqui (mesmo padrao do `workflow-engine`).
 */
async function callerRoleIn(
  admin: SupabaseClient,
  userId: string,
  organizationId: string,
): Promise<string | null> {
  const { data, error } = await admin
    .from("organization_members")
    .select("role")
    .eq("user_id", userId)
    .eq("organization_id", organizationId)
    .maybeSingle();
  if (error || !data) return null;
  return (data as { role: string }).role;
}

const GMAPS_API_BASE = "https://gmaps.atomicabr.com.br/api/v1";

const ALLOWED_ORIGINS = [
  "https://promo-lux-v2.vercel.app",
  "http://localhost:8080",
  "http://localhost:8081",
  "http://localhost:8082",
  "http://localhost:5173",
  "http://127.0.0.1:8080",
  "http://127.0.0.1:8081",
  "http://127.0.0.1:8082",
  "http://127.0.0.1:5173",
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin)
    ? origin
    : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": `${CABECALHOS_SDK}, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version, idempotency-key`,
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Vary": "Origin",
  };
}

// ── Structured Logger ──
function createLogger(requestId: string, traceId?: string) {
  const base = {
    function: "gmaps-proxy",
    request_id: requestId,
    trace_id: traceId,
  };
  return {
    info: (msg: string, data?: Record<string, unknown>) =>
      console.info(
        JSON.stringify({
          ...base,
          level: "info",
          msg,
          ...data,
          ts: new Date().toISOString(),
        }),
      ),
    warn: (msg: string, data?: Record<string, unknown>) =>
      console.warn(
        JSON.stringify({
          ...base,
          level: "warn",
          msg,
          ...data,
          ts: new Date().toISOString(),
        }),
      ),
    error: (msg: string, data?: Record<string, unknown>) =>
      console.error(
        JSON.stringify({
          ...base,
          level: "error",
          msg,
          ...data,
          ts: new Date().toISOString(),
        }),
      ),
  };
}

function badRequest(corsHeaders: Record<string, string>, details: unknown) {
  return new Response(JSON.stringify({ error: "Invalid input", details }), {
    status: 400,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ── Schemas ──

const CreateJobSchema = z.object({
  name: z.string().min(1).max(255),
  keywords: z.array(z.string().min(1).max(200)).min(1).max(20),
  lang: z.string().min(2).max(5).optional(),
  zoom: z.number().optional(),
  lat: z.string().optional(),
  lon: z.string().optional(),
  fast_mode: z.boolean().optional(),
  radius: z.number().optional(),
  depth: z.number().optional(),
  email: z.boolean().optional(),
  max_time: z.number().optional(),
  proxies: z.array(z.string()).optional(),
});

/**
 * Geocodificacao via Nominatim feita no servidor.
 *
 * Politica do Nominatim: no maximo 1 requisicao por segundo e `User-Agent`
 * identificavel com contato. O cache de processo evita bater no servico para o
 * mesmo endereco dentro da mesma instancia da edge.
 */
const LIMITE_GEOCODE_POR_HORA = 600;

/**
 * Teto da raspagem que vai direto à Places API quando o interruptor
 * "Places API (New)" está ligado (cada keyword é uma consulta paga, tier "pro").
 * Mesmo nome e mesmo teto da edge `gmaps-places-search`, que consome o mesmo recurso.
 */
const LIMITE_PLACES_DIRETO_POR_HORA = 240;
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const NOMINATIM_USER_AGENT = Deno.env.get("NOMINATIM_USER_AGENT") ??
  "Promo-Lux-EdgeGeocode/1.0 (+https://promolux.com.br)";

const geocodeCache = new Map<string, { lat: number; lng: number } | null>();
const GEOCODE_CACHE_MAX = 500;
let ultimaChamadaNominatim = 0;

function dormir(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function geocodificar(
  location: string,
): Promise<{ lat: number; lng: number } | null> {
  const chave = location.trim().toLowerCase();
  if (!chave) return null;
  if (geocodeCache.has(chave)) return geocodeCache.get(chave)!;

  // Espaca as chamadas externas em ~1,1 s, mesmo requisito que o front
  // cumpria com setTimeout e que agora fica do lado do servidor.
  const espera = 1100 - (Date.now() - ultimaChamadaNominatim);
  if (espera > 0) await dormir(espera);
  ultimaChamadaNominatim = Date.now();

  let resultado: { lat: number; lng: number } | null = null;
  try {
    const alvo = new URL(NOMINATIM_URL);
    alvo.searchParams.set("format", "json");
    alvo.searchParams.set("limit", "1");
    alvo.searchParams.set("q", location);
    const res = await fetchComPrazo(
      alvo.toString(),
      { headers: { "User-Agent": NOMINATIM_USER_AGENT, Accept: "application/json" } },
      { prazoMs: PRAZOS_MS.buscaLugares, rotulo: "nominatim" },
    );
    if (res.ok) {
      const dados = await res.json().catch(() => []);
      const primeiro = Array.isArray(dados) ? dados[0] : null;
      const lat = primeiro ? parseFloat(String(primeiro.lat)) : NaN;
      const lng = primeiro ? parseFloat(String(primeiro.lon)) : NaN;
      if (Number.isFinite(lat) && Number.isFinite(lng)) resultado = { lat, lng };
    }
  } catch (err) {
    console.warn(JSON.stringify({
      level: "warn",
      function: "gmaps-proxy",
      msg: "geocode_falhou",
      location,
      error: (err as Error).message,
      ts: new Date().toISOString(),
    }));
  }

  if (geocodeCache.size >= GEOCODE_CACHE_MAX) geocodeCache.clear();
  geocodeCache.set(chave, resultado);
  return resultado;
}

/**
 * Sincronizacao agendada (cron 28 `sync-gmaps-jobs`): mesma acao `list` do
 * fluxo autenticado, porem sem usuario. Escopo estrito -- apenas atualiza o
 * status de jobs que JA existem no banco (casados por external_id). Nunca
 * insere linha orfa sem user_id e nunca apaga nada.
 */
async function runAutoSync(
  corsHeaders: Record<string, string>,
): Promise<Response> {
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let externalJobs: Record<string, unknown>[] = [];
  let apiOnline = false;

  try {
    const res = await fetch(`${GMAPS_API_BASE}/jobs`, {
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      externalJobs = await res.json();
      apiOnline = true;
      await reportSuccess(admin, "gmaps-api");
    }
  } catch (_err) {
    await reportFailure(admin, "gmaps-api");
  }

  const VALID = [
    "pending",
    "running",
    "working",
    "completed",
    "failed",
    "cancelled",
  ];
  let updated = 0;

  for (const job of externalJobs) {
    const status = (job.Status as string) === "ok"
      ? "completed"
      : (job.Status as string);
    if (!VALID.includes(status)) continue;

    const { data: rows } = await admin
      .from("scrape_jobs")
      .select("id, status, external_id")
      .eq("external_id", job.ID as string)
      .eq("source", "gmaps");

    for (const row of rows ?? []) {
      if (row.status === status) continue;

      // E038 (A-093): a sincronizacao por minuto nao pode ressuscitar o que o
      // usuario interrompeu. Se o local esta `cancelled` e o fornecedor ainda
      // lista a busca com outro estado, a maquina de estados barra a gravacao
      // (`cancelled` so sai por RETRY, que quem dispara e a tela). Antes o
      // update cego levava `cancelled` de volta para `working`/`completed` e o
      // job voltava a gastar e a gravar resultado depois de cancelado.
      if (row.status === "cancelled") {
        console.info(
          JSON.stringify({
            msg: "sync_pula_cancelado",
            job_id: row.id,
            fornecedor: status,
          }),
        );
        // A corrida e cancelar enquanto o fornecedor ja tinha terminado: o
        // DELETE externo do botao pode ter chegado tarde, entao repete para
        // a busca parar de ocupar a frota.
        if (status !== "failed" && row.external_id) {
          try {
            await fetch(`${GMAPS_API_BASE}/jobs/${row.external_id}`, {
              method: "DELETE",
              signal: AbortSignal.timeout(5000),
            });
          } catch (cancelErr) {
            console.error(
              JSON.stringify({
                msg: "sync_cancel_retry_error",
                job_id: row.id,
                error: (cancelErr as Error).message,
              }),
            );
          }
        }
        continue;
      }

      if (!podeGravar(row.status as ScrapeJobStatus, "COMPLETE")) {
        console.info(
          JSON.stringify({
            msg: "sync_pula_transicao_ilegal",
            job_id: row.id,
            de: row.status,
            para: status,
          }),
        );
        continue;
      }

      await admin
        .from("scrape_jobs")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", row.id);
      updated++;

      // Item 24: a busca terminou no fornecedor e ninguem trazia as empresas.
      const { data: dono } = await admin
        .from("scrape_jobs")
        .select(
          "id, external_id, name, config, organization_id, user_id, auto_sync",
        )
        .eq("id", row.id)
        .single();
      if (status === "completed" && dono?.auto_sync && dono.external_id) {
        try {
          const r = await sincronizaResultadosDoJob(admin, {
            job: {
              id: dono.id,
              external_id: dono.external_id,
              name: dono.name,
              config: dono.config,
              organization_id: dono.organization_id,
            },
            userId: dono.user_id,
          });
          console.info(
            JSON.stringify({
              msg: "auto_sync_done",
              job_id: dono.id,
              companies: r.companies_created,
            }),
          );
        } catch (syncErr) {
          console.error(
            JSON.stringify({
              msg: "auto_sync_failed",
              job_id: dono.id,
              error: (syncErr as Error).message,
            }),
          );
        }
      }
    }
  }

  return new Response(
    JSON.stringify({
      ok: true,
      api_online: apiOnline,
      external: externalJobs.length,
      updated,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
}

/**
 * Item 24 (reverificacao 2026-12-05): baixa/grava os resultados de uma busca do
 * Google Maps e avisa o dono. Saiu de dentro de `sync-results` porque o "sync
 * automatico" da tela (`scrape_jobs.auto_sync`) nunca existiu: era um
 * comentario e um `log.info`. A busca terminava no fornecedor e as empresas
 * nao chegavam; agora a mesma rotina atende o botao e a automacao.
 */
async function sincronizaResultadosDoJob(
  supabase: SupabaseClient,
  params: {
    job: {
      id: string;
      external_id: string | null;
      name: string | null;
      config: unknown;
      organization_id: string;
    };
    userId: string;
  },
): Promise<{ companies_created: number; total_results: number }> {
  const { job } = params;
  let results: RawGmapsRow[] = [];
  const jobConfig = (job.config ?? {}) as {
    keywords?: string[];
    lang?: string;
    max_results?: number;
  };
  const isPlacesJob = String(job.external_id).startsWith("places:");
  try {
    if (isPlacesJob) {
      // E063 / O23-teto-places: o teto unico (mesmo contador da Places API
      // direta, 240/h por organizacao) e conferido antes da consulta paga.
      const consulta = await fetchPlacesComTeto(supabase, {
        organizationId: job.organization_id,
        userId: params.userId,
        keywords: jobConfig.keywords ?? [],
        maxResults: jobConfig.max_results ?? 20,
        lang: jobConfig.lang ?? "pt-BR",
        region: "br",
        onConsulta: criadorDeRegistroDeUso(supabase, job.organization_id),
      });
      if (consulta.recusado) {
        await supabase
          .from("scrape_jobs")
          .update({
            status: "failed",
            error_message: consulta.recusado.status === 429
              ? "Limite de consultas da Places API por hora atingido"
              : "Nao foi possivel verificar o limite de consultas da Places API",
            completed_at: new Date().toISOString(),
          })
          .eq("id", job.id)
          .eq("organization_id", job.organization_id);
        throw Object.assign(
          new Error(
            consulta.recusado.status === 429
              ? "Limite de consultas da Places API por hora atingido"
              : "Contador de consultas da Places API indisponivel",
          ),
          { rateLimit: consulta.recusado },
        );
      }
      results = (consulta.linhas ?? []) as RawGmapsRow[];
      if (!results.length) throw new Error("Places API returned no results");
    } else {
      // Tenta JSON primeiro (endpoint mais rico), fallback para CSV.
      let res = await fetch(
        `${GMAPS_API_BASE}/jobs/${job.external_id}/download?format=json`,
        {
          signal: AbortSignal.timeout(30000),
        },
      );
      let isJson = res.ok &&
        (res.headers.get("content-type") || "").includes("json");
      if (!res.ok) {
        res = await fetch(
          `${GMAPS_API_BASE}/jobs/${job.external_id}/download`,
          {
            signal: AbortSignal.timeout(30000),
          },
        );
        isJson = (res.headers.get("content-type") || "").includes("json");
      }
      if (res.ok) {
        const text = await res.text();
        if (isJson) {
          try {
            const parsed = JSON.parse(text);
            results = Array.isArray(parsed) ? parsed as RawGmapsRow[] : [];
          } catch {
            results = parseCsv(text);
          }
        } else {
          results = parseCsv(text);
        }
      }
    }
  } catch (err) {
    console.error("gmaps_api_download_error", {
      error: (err as Error).message,
      job_id: job.id,
    });
    throw new Error("Failed to download results from external API", { cause: err });
  }

  // Gravacao unica (G16-1): vive em _shared/scrape-results-save.ts.
  const { saved: companiesCreated } = await saveScrapeResults(supabase, {
    organizationId: job.organization_id,
    userId: params.userId,
    jobId: job.id,
    rows: results,
    ipcCriteria: await loadIpcCriteria(
      supabase,
      params.userId,
      job.organization_id,
    ),
    onRowError: (error, name) =>
      console.warn("company_upsert_failed", { error: error.message, name }),
  });

  await supabase
    .from("scrape_jobs")
    .update({
      results_count: companiesCreated,
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", job.id)
    .eq("user_id", params.userId);

  // Item 54: quem desligou "Raspagens concluidas" (`scrape_notifs`) nao
  // recebe mais este aviso.
  const destinoRaspagem: string | undefined = companiesCreated > 0
    ? (
      await filtrarPorPreferencia(
        supabase as never,
        [params.userId],
        "scrape",
        (erro) =>
          console.warn("notification_pref_lookup_failed", {
            error: erro.message,
          }),
      ) as string[]
    )[0]
    : undefined;

  if (destinoRaspagem) {
    await supabase.from("notifications").insert({
      user_id: params.userId,
      organization_id: job.organization_id,
      type: "scrape",
      title: companiesCreated === 1
        ? "Nova empresa importada"
        : `${companiesCreated} novas empresas importadas`,
      message: companiesCreated === 1
        ? `1 empresa foi importada via Google Maps.`
        : `${companiesCreated} empresas foram importadas via Google Maps.`,
      metadata: {
        deep_link: "/?view=companies",
        job_id: job.id,
        job_name: job.name,
        companies_created: companiesCreated,
        total_results: results.length,
      },
    });
  }

  return { companies_created: companiesCreated, total_results: results.length };
}

serve(async (req) => {
  const requestId = crypto.randomUUID();
  const traceparent = getTraceparent(req.headers);
  const traceId = traceparent
    ? parseTraceparent(traceparent)?.traceId
    : crypto.randomUUID().replace(/-/g, "");
  const log = createLogger(requestId, traceId);
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Healthcheck anônimo — usado por probes de uptime e pelo scheduler do
  // Supabase (que bate na raiz da função sem Authorization). Retorna 204 sem
  // exigir auth e sem emitir warn de auth_missing, evitando ruído nos logs.
  // Considera healthcheck qualquer GET sem Authorization em rotas neutras
  // ("/", "/gmaps-proxy", "/health"), o que cobre tanto invocações via
  // supabase.functions.invoke quanto probes diretos ao domínio da função.
  const url = new URL(req.url);
  const isNeutralPath = url.pathname === "/" ||
    url.pathname.endsWith("/gmaps-proxy") ||
    url.pathname.endsWith("/health");
  if (
    req.method === "GET" && isNeutralPath && !req.headers.get("Authorization")
  ) {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const start = performance.now();

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  // Invocacao por cron (cron 28 `sync-gmaps-jobs`, 1x/min): o cron nao tem
  // usuario dono. Caminho dedicado, restrito a atualizar status de jobs ja
  // existentes. Basta a credencial de cron valida — o front sempre manda JWT
  // de usuario, entao nao ha ambiguidade.
  const authHeader = req.headers.get("Authorization");
  if (isCronAuthorized(req)) {
    return await runAutoSync(corsHeaders);
  }

  // Validate JWT
  if (!authHeader?.startsWith("Bearer ")) {
    log.warn("auth_missing");
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const anonClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: userError } = await anonClient.auth.getUser();
  if (userError || !user) {
    log.warn("auth_invalid", { error: userError?.message });
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const userId = user.id;

  const supabase = createClient(supabaseUrl, supabaseKey);

  // O client acima e service_role, entao `auth.uid()` e NULL nos DEFAULTs das
  // tabelas e `default_org_for_current_user()` tambem devolve NULL. Sem isso o
  // INSERT em scrape_jobs falhava com "null value in column organization_id"
  // para qualquer usuario, e a extracao nunca gravava um job.
  const userOrgId = (await getUserOrgIds(supabase, userId))[0] ?? null;

  const actionRaw = url.searchParams.get("action");

  // Opcoes da camada de contrato, usadas em toda validacao desta funcao.
  const opcoesContrato = { escopo: "gmaps-proxy", headers: corsHeaders };

  // Validate action param
  const actionParsed = validarValor(
    { action: actionRaw ?? undefined },
    ParametrosAcao,
    opcoesContrato,
  );
  if (!actionParsed.ok) return actionParsed.resposta;
  const action = actionParsed.dados.action;

  log.info("request_start", { method: req.method, action, user_id: userId });

  try {
    // LIST JOBS
    if (action === "list" && req.method === "GET") {
      let externalJobs: Record<string, unknown>[] = [];
      let apiOnline = false;
      // O fallback (Places API) mantem a extracao funcional sem o scraper
      // externo. A UI precisa refletir isso: antes so o host morto contava e o
      // painel mostrava "Offline" mesmo com a extracao funcionando.
      const placesAvailable = Boolean(Deno.env.get("GOOGLE_MAPS_API_KEY"));
      const CIRCUIT_OPEN = Symbol("gmaps-circuit-open");
      try {
        const isHealthy = await checkCircuitBreaker(supabase, "gmaps-api");
        if (!isHealthy) {
          // Circuito aberto so afeta a sincronizacao com o scraper externo.
          // Retornar `jobs: []` aqui escondia os jobs do proprio usuario.
          log.warn("circuit_breaker_open", {
            service: "gmaps-api",
            fallback: placesAvailable,
          });
          apiOnline = placesAvailable;
          throw CIRCUIT_OPEN;
        }

        const res = await fetch(`${GMAPS_API_BASE}/jobs`, {
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) {
          externalJobs = await res.json();
          apiOnline = true;
          await reportSuccess(supabase, "gmaps-api");

          for (const job of externalJobs) {
            const status = (job.Status as string) === "ok"
              ? "completed"
              : job.Status as string;

            // G16-3 / etapa 054: a listagem do fornecedor e COMPARTILHADA entre
            // clientes (o endpoint nao aceita credencial), entao ela so serve
            // para ATUALIZAR o estado dos jobs que a organizacao ja tem. Antes,
            // todo job devolvido era inserido como se fosse do solicitante e o
            // cliente passava a ver o nome e a config das buscas de outro
            // cliente. Filtrar por nome nao resolve — nomes colidem entre
            // clientes: o vinculo e o `external_id` ja associado aqui na base.
            const { data: existing } = await supabase
              .from("scrape_jobs")
              .select("id, status, auto_sync, external_id")
              .eq("external_id", job.ID as string)
              .eq("organization_id", userOrgId)
              .maybeSingle();

            if (!existing) {
              log.warn("external_job_sem_vinculo_local", {
                external_id: job.ID as string,
              });
            } else if (existing.status === "cancelled") {
              // E038 (A-093): mesmo guarda da sincronizacao agendada. O job
              // local interrompido nao volta a `working`/`completed` so porque
              // o fornecedor ainda lista a busca; so o RETRY da tela reabre.
              log.info("list_pula_cancelado", {
                job_id: existing.id,
                fornecedor: status,
              });
            } else {
              if (
                status === "completed" && existing.status !== "completed" &&
                existing.auto_sync
              ) {
                // Item 24: "sync automatico" era so log. Agora grava de fato,
                // com a mesma rotina do botao e sem refazer a consulta paga.
                log.info("triggering_auto_sync", { job_id: existing.id });
                try {
                  const { data: completo } = await supabase
                    .from("scrape_jobs")
                    .select(
                      "id, external_id, name, config, organization_id, user_id",
                    )
                    .eq("id", existing.id)
                    .eq("organization_id", userOrgId)
                    .single();
                  if (completo) {
                    const r = await sincronizaResultadosDoJob(supabase, {
                      job: {
                        id: completo.id,
                        external_id: completo.external_id,
                        name: completo.name,
                        config: completo.config,
                        organization_id: completo.organization_id,
                      },
                      userId: completo.user_id,
                    });
                    log.info("auto_sync_done", {
                      job_id: existing.id,
                      companies: r.companies_created,
                    });
                  }
                } catch (syncErr) {
                  log.error("auto_sync_failed", {
                    job_id: existing.id,
                    error: (syncErr as Error).message,
                  });
                }
              }

              // Atualiza o job LOCAL (por id): o `external_id` sozinho nao
              // identifica uma linha e o filtro por `user_id` errava quando
              // outro membro da organizacao foi quem criou a busca.
              // E427: so marcar `completed` sem reconciliar o contador deixava
              // job com resultados gravados e `results_count=0` (o painel
              // mostrava "0 resultados"). Reconcilia com o que ja existe.
              const updateJob: Record<string, unknown> = { status: status };
              if (status === "completed") {
                const { count: gravados } = await supabase
                  .from("scrape_results")
                  .select("id", { count: "exact", head: true })
                  .eq("job_id", existing.id);
                if ((gravados ?? 0) > 0) {
                  updateJob.results_count = gravados;
                  updateJob.completed_at = new Date().toISOString();
                }
              }
              await supabase
                .from("scrape_jobs")
                .update(updateJob)
                .eq("id", existing.id)
                .eq("organization_id", userOrgId);
            }
          }
        }
      } catch (err) {
        if (err !== CIRCUIT_OPEN) {
          log.error("gmaps_api_list_error", { error: (err as Error).message });
          await reportFailure(supabase, "gmaps-api");
        }
        // Scraper externo indisponivel: a extracao continua via Places API.
        if (placesAvailable) apiOnline = true;
      }

      const { data: dbJobs, error } = await supabase
        .from("scrape_jobs")
        .select("*")
        .eq("source", "gmaps")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", {
        action,
        duration_ms: duration,
        jobs_count: dbJobs?.length ?? 0,
      });

      return new Response(
        JSON.stringify({ jobs: dbJobs, api_online: apiOnline }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // CREATE JOB
    if (action === "create" && req.method === "POST") {
      const idempotencyKey = req.headers.get("idempotency-key");

      if (idempotencyKey) {
        const { data: existingKey } = await supabase
          .from("idempotency_keys")
          .select("response_body, status_code")
          .eq("key", idempotencyKey)
          .eq("user_id", userId)
          .maybeSingle();

        if (existingKey) {
          log.info("idempotency_hit", { key: idempotencyKey });
          return new Response(JSON.stringify(existingKey.response_body), {
            status: existingKey.status_code,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
              "x-idempotency-hit": "true",
            },
          });
        }
      }

      const parsed = await validarCorpo(req, CorpoCriarJob, opcoesContrato);
      if (!parsed.ok) return parsed.resposta;
      if (!userOrgId) {
        return new Response(
          JSON.stringify({ error: "User is not a member of any organization" }),
          {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
      const body = { name: parsed.dados.name, ...parsed.dados.config };

      // G4: injeta proxies ativos da organização quando o usuário não passou explícitos.
      // Etapa 033 (G12-3): o client acima é service_role e ignora RLS, então sem o
      // filtro abaixo a raspagem de uma organização usava (e entregava ao scraper
      // externo) as credenciais de proxy de outra. `org_proxies` é admin-only.
      let orgProxies: string[] = [];
      if (userOrgId && !parsed.dados.config.proxies?.length) {
        const { data: proxyRows } = await supabase
          .from("org_proxies")
          .select("url")
          .eq("organization_id", userOrgId)
          .eq("is_active", true)
          .order("last_used_at", { ascending: true, nullsFirst: true })
          .limit(10);
        orgProxies = (proxyRows ?? []).map((p: { url: string }) => p.url);
        if (orgProxies.length) body.proxies = orgProxies;
      }

      // Melhoria #8 / A-052: trace_id correlacionado (gmaps-proxy → scrape_jobs →
      // worker). Usa o trace da requisicao quando o navegador manda `traceparent`;
      // so gera um novo quando falta, senao a busca perde o fio no meio do caminho.
      const traceId = traceIdDaRequisicao(req) ?? crypto.randomUUID().replace(/-/g, "");
      const configPayload = {
        keywords: parsed.dados.config.keywords,
        lang: parsed.dados.config.lang,
        zoom: parsed.dados.config.zoom,
        lat: parsed.dados.config.lat,
        lon: parsed.dados.config.lon,
        fast_mode: parsed.dados.config.fast_mode,
        radius: parsed.dados.config.radius,
        depth: parsed.dados.config.depth,
        email: parsed.dados.config.email,
        max_time: parsed.dados.config.max_time,
        proxies: body.proxies ?? [],
        extra_reviews: parsed.dados.config.extra_reviews,
      };

      const { data: dbJob, error: dbError } = await supabase
        .from("scrape_jobs")
        .insert({
          user_id: userId,
          organization_id: userOrgId,
          name: parsed.dados.name,
          status: "pending",
          source: "gmaps",
          auto_sync: parsed.dados.auto_sync,
          extra_reviews: parsed.dados.config.extra_reviews,
          config: configPayload,
          trace_id: traceId,
        })
        .select()
        .single();

      // Rodada #4 (idempotência) + Rodada #27 (fix): se já existe job ativo
      // com mesma config (config_hash único parcial disparou 23505), retorna
      // o existente em vez de estourar 500. O bug histórico usava
      // `.eq("config_hash", null)`, que em PostgREST NUNCA casa (NULL != NULL);
      // dedup silenciosamente falhava e o usuário via 500 no fluxo normal.
      // Agora comparamos pelo `config_hash` real quando o banco expôs no
      // details do 23505 ou por dedup textual do payload como fallback.
      if (dbError && (dbError as { code?: string }).code === "23505") {
        const details = (dbError as { details?: string }).details ?? "";
        const orgIdFromErr =
          details.match(/organization_id[^,]*, ([^)]+)/)?.[1] ?? userId;
        const hashFromErr = details.match(/config_hash[^,]*, ([^)]+)/)?.[1];
        const q = supabase
          .from("scrape_jobs")
          .select("id, external_id, status, trace_id")
          .eq("organization_id", orgIdFromErr)
          .in("status", ["pending", "running", "working"])
          .order("created_at", { ascending: false })
          .limit(1);
        const existingRes = hashFromErr
          ? await q.eq("config_hash", hashFromErr).maybeSingle()
          : await q.maybeSingle();
        const existing = existingRes.data;
        if (existing) {
          log.info("gmaps_create_dedup_hit", {
            existing_id: existing.id,
            trace_id: existing.trace_id,
          });
          return new Response(
            JSON.stringify({
              id: existing.id,
              external_id: existing.external_id,
              status: existing.status,
              deduplicated: true,
            }),
            {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
              status: 200,
            },
          );
        }
      }
      if (dbError) throw dbError;

      let externalId: string | null = null;
      let responseBody: Record<string, unknown> = {
        id: dbJob.id,
        status: "pending",
        trace_id: traceId,
      };

      // Interruptor "Places API (New)" (PlacesApiNewToggle.tsx, flag
      // use_places_api_new). Ligado: a raspagem pula o scraper externo e vai
      // direto à Places API (paga), pelo mesmo caminho da contingência abaixo.
      // Desligado: nada muda — scraper externo primeiro, Places só se ele falhar.
      const { data: placesPrimeiro } = await supabase.rpc(
        "is_places_api_new_enabled",
      );
      const placesDireto =
        placesPrimeiro === true &&
        !!Deno.env.get("GOOGLE_MAPS_API_KEY") &&
        !!parsed.dados.config.keywords?.length;
      if (placesDireto) {
        const limite = await checkFunctionRateLimit(supabase, {
          functionName: "gmaps-places-search",
          organizationId: userOrgId,
          userId,
          limitPerHour: LIMITE_PLACES_DIRETO_POR_HORA,
        });
        if (limite) {
          await supabase
            .from("scrape_jobs")
            .update({
              status: "failed",
              error_message: "Limite de consultas da Places API por hora atingido",
              completed_at: new Date().toISOString(),
            })
            .eq("id", dbJob.id);
          return new Response(JSON.stringify(rateLimitResponseBody(limite)), {
            status: limite.status,
            headers: {
              ...corsHeaders,
              "Content-Type": "application/json",
              "Retry-After": limite.retryAfter,
            },
          });
        }
      }

      if (!placesDireto) {
        try {
          const isHealthy = await checkCircuitBreaker(supabase, "gmaps-api");
          if (!isHealthy) throw new Error("Circuit breaker is open");

          const res = await fetch(`${GMAPS_API_BASE}/jobs`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: body.name,
              keywords: body.keywords,
              lang: body.lang,
              zoom: body.zoom,
              lat: body.lat,
              lon: body.lon,
              fast_mode: body.fast_mode,
              radius: body.radius,
              depth: body.depth,
              email: body.email,
              max_time: body.max_time,
              proxies: body.proxies,
            }),
            signal: AbortSignal.timeout(10000),
          });

          if (res.ok) {
            const result = await res.json();
            externalId = result.id || result.ID;
            responseBody = {
              id: dbJob.id,
              external_id: externalId,
              status: "running",
            };
            await reportSuccess(supabase, "gmaps-api");

            await supabase
              .from("scrape_jobs")
              .update({ external_id: externalId, status: "running" })
              .eq("id", dbJob.id);
          } else {
            await reportFailure(supabase, "gmaps-api");
          }
        } catch (err) {
          log.error("gmaps_api_create_error", { error: (err as Error).message });
          await reportFailure(supabase, "gmaps-api");
        }
      }

      // Fallback: o scraper externo nao devolveu external_id. Em vez de deixar
      // o job pendurado para sempre (o sintoma historico: `api_online: false`
      // e nenhum resultado), a busca vai direto na Places API usando as
      // keywords gravadas no `config` — e o que voltar e GRAVADO pelo mesmo
      // gravador dos outros caminhos (`_shared/scrape-results-save.ts`), antes
      // de concluir. Antes disto o job era marcado como concluido com
      // `results_count` e nenhuma empresa gravada, e o `sync-results` pagava a
      // mesma consulta de novo.
      if (!externalId) {
        const keywords = parsed.dados.config.keywords ?? [];
        if (Deno.env.get("GOOGLE_MAPS_API_KEY") && keywords.length) {
          // E063 / O23-teto-places: o teto unico da Places API (240/h por
          // organizacao) e conferido antes da contingencia paga. Estourou:
          // o job fica marcado como falha com o motivo, sem chamar a Places.
          const consulta = await fetchPlacesComTeto(supabase, {
            organizationId: userOrgId,
            userId,
            keywords,
            maxResults: 20,
            lang: parsed.dados.config.lang ?? "pt-BR",
            region: "br",
            onConsulta: criadorDeRegistroDeUso(supabase, userOrgId),
          });
          if (consulta.recusado) {
            const motivo = consulta.recusado.status === 429
              ? "Limite de consultas da Places API por hora atingido"
              : "Nao foi possivel verificar o limite de consultas da Places API";
            await supabase
              .from("scrape_jobs")
              .update({
                status: "failed",
                error_message: motivo,
                completed_at: new Date().toISOString(),
              })
              .eq("id", dbJob.id);
            responseBody = {
              id: dbJob.id,
              status: "failed",
              fallback: "places_api",
              error: consulta.recusado.error,
              results_count: 0,
              ...rateLimitResponseBody(consulta.recusado),
            };
            log.warn("places_fallback_teto_atingido", {
              job_id: dbJob.id,
              keywords,
              status: consulta.recusado.status,
              current_count: consulta.recusado.currentCount,
              limit: consulta.recusado.limit,
            });
            return new Response(JSON.stringify(responseBody), {
              status: consulta.recusado.status,
              headers: {
                ...corsHeaders,
                "Content-Type": "application/json",
                "Retry-After": consulta.recusado.retryAfter,
              },
            });
          }
          externalId = `places:${dbJob.id}`;
          const fallbackResults = consulta.linhas ?? [];
          const { saved } = await saveScrapeResults(supabase, {
            organizationId: userOrgId,
            userId,
            jobId: dbJob.id,
            rows: fallbackResults ?? [],
            ipcCriteria: await loadIpcCriteria(supabase, userId, userOrgId),
            onRowError: (error, name) =>
              console.warn("company_upsert_failed", {
                error: error.message,
                name,
              }),
          });

          if (saved === 0) {
            // Nada gravado = tarefa sem resultado. Nao mentir "concluido".
            await supabase
              .from("scrape_jobs")
              .update({
                external_id: externalId,
                status: "failed",
                error_message: "Places API nao devolveu empresas para gravar",
                completed_at: new Date().toISOString(),
              })
              .eq("id", dbJob.id);
            responseBody = {
              id: dbJob.id,
              external_id: externalId,
              status: "failed",
              fallback: "places_api",
              results_count: 0,
            };
            log.warn("places_fallback_empty", { job_id: dbJob.id, keywords });
          } else {
            await supabase
              .from("scrape_jobs")
              .update({
                external_id: externalId,
                status: "completed",
                results_count: saved,
                completed_at: new Date().toISOString(),
              })
              .eq("id", dbJob.id);
            responseBody = {
              id: dbJob.id,
              external_id: externalId,
              status: "completed",
              fallback: "places_api",
              results_count: saved,
            };
            log.info("places_fallback_create", {
              job_id: dbJob.id,
              keywords,
              results: saved,
            });
          }
        }
      }

      if (idempotencyKey) {
        await supabase.from("idempotency_keys").insert({
          user_id: userId,
          key: idempotencyKey,
          response_body: responseBody,
          status_code: 200,
        });
      }

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", {
        action,
        duration_ms: duration,
        job_id: dbJob.id,
        external_id: externalId,
      });

      return new Response(JSON.stringify(responseBody), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // CANCELAR JOB (interrompe sem apagar)
    if (action === "cancel" && req.method === "DELETE") {
      const idParsed = validarValor(
        { id: url.searchParams.get("id") ?? undefined },
        ParametrosId,
        opcoesContrato,
      );
      if (!idParsed.ok) return idParsed.resposta;
      const jobId = idParsed.dados.id;

      // Escopo por ORGANIZACAO: qualquer membro cancela a busca da equipe (antes
      // so quem criou o job conseguia, porque o filtro era por `user_id`).
      const { data: job } = await supabase
        .from("scrape_jobs")
        .select("external_id, status")
        .eq("id", jobId)
        .eq("organization_id", userOrgId)
        .single();

      if (!job) {
        return new Response(JSON.stringify({ error: "job_nao_encontrado" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (job.status === "completed" || job.status === "cancelled") {
        // Ja terminou: cancelar nao faz sentido e o registro tem que ficar.
        return new Response(JSON.stringify({ error: "job_nao_cancelavel", status: job.status }), {
          status: 409,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (job.external_id) {
        try {
          await fetch(`${GMAPS_API_BASE}/jobs/${job.external_id}`, {
            method: "DELETE",
            signal: AbortSignal.timeout(5000),
          });
        } catch (err) {
          // Frota externa pode ja ter terminado; o estado local manda.
          log.error("gmaps_api_cancel_error", {
            error: (err as Error).message,
            job_id: jobId,
          });
        }
      }

      // Cancelar NAO apaga: o historico da busca (config, resultados ja
      // importados) continua disponivel na tela e nos relatorios.
      const { error } = await supabase
        .from("scrape_jobs")
        .update({ status: "cancelled" })
        .eq("id", jobId)
        .eq("organization_id", userOrgId);
      if (error) throw error;

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", {
        action,
        duration_ms: duration,
        job_id: jobId,
      });

      return new Response(JSON.stringify({ success: true, status: "cancelled" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // E038 (A-087): "Tentar Novamente" reenfileira de verdade.
    //
    // Antes a tela so gravava `pending` em `scrape_jobs`: o `scrape-queue-worker`
    // le apenas `scrape_queue`, entao a busca nova nunca rodava. Aqui o job
    // cancelado/falho volta a `pending` pela maquina de estados (RETRY), perde o
    // `external_id` do fornecedor antigo e entra em `scrape_queue`, a unica
    // fila que o worker le. O papel do chamador e revalidado aqui.
    if (action === "retry" && req.method === "POST") {
      const idParsed = validarValor(
        { id: url.searchParams.get("id") ?? undefined },
        ParametrosId,
        opcoesContrato,
      );
      if (!idParsed.ok) return idParsed.resposta;
      const jobId = idParsed.dados.id;

      const { data: job, error: jobError } = await supabase
        .from("scrape_jobs")
        .select("id, organization_id, status, source")
        .eq("id", jobId)
        .eq("organization_id", userOrgId)
        .maybeSingle();
      if (jobError) throw jobError;
      if (!job) {
        return new Response(JSON.stringify({ error: "job_nao_encontrado" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Autorizacao revalidada: service_role nao passa por RLS.
      const role = await callerRoleIn(supabase, userId, job.organization_id);
      if (!hasMinRole(role, "sdr")) {
        return new Response(JSON.stringify({ error: "sem_permissao" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (!podeGravar(job.status as ScrapeJobStatus, "RETRY")) {
        return new Response(
          JSON.stringify({
            error: "job_nao_retentavel",
            status: job.status,
          }),
          {
            status: 409,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }

      const { error: updateError } = await supabase
        .from("scrape_jobs")
        .update({
          status: "pending",
          external_id: null,
          error_message: null,
          started_at: null,
          completed_at: null,
        })
        .eq("id", jobId)
        .eq("organization_id", job.organization_id);
      if (updateError) throw updateError;

      // `auth.uid()` e NULL neste client (service_role); a funcao cai no
      // `default_org_for_current_user()`, que tambem e NULL. Por isso a linha
      // da fila e inserida aqui, com a organizacao e o usuario ja conferidos.
      const { data: queueId, error: queueError } = await supabase
        .from("scrape_queue")
        .insert({
          organization_id: job.organization_id,
          user_id: userId,
          scrape_job_id: jobId,
          source: job.source ?? "gmaps",
          payload: { retry: true },
          status: "queued",
          attempts: 0,
          next_run_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (queueError) throw queueError;

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", {
        action,
        duration_ms: duration,
        job_id: jobId,
        queue_id: queueId?.id,
      });

      return new Response(
        JSON.stringify({ success: true, status: "pending", queue_id: queueId?.id }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (action === "delete" && req.method === "DELETE") {
      const idParsed = validarValor(
        { id: url.searchParams.get("id") ?? undefined },
        ParametrosId,
        opcoesContrato,
      );
      if (!idParsed.ok) return idParsed.resposta;
      const jobId = idParsed.dados.id;

      const { data: job } = await supabase
        .from("scrape_jobs")
        .select("external_id")
        .eq("id", jobId)
        .eq("user_id", userId)
        .single();

      if (job?.external_id) {
        try {
          await fetch(`${GMAPS_API_BASE}/jobs/${job.external_id}`, {
            method: "DELETE",
            signal: AbortSignal.timeout(5000),
          });
        } catch (err) {
          log.error("gmaps_api_delete_error", {
            error: (err as Error).message,
            job_id: jobId,
          });
        }
      }

      const { error } = await supabase.from("scrape_jobs").delete().eq(
        "id",
        jobId,
      ).eq("user_id", userId);
      if (error) throw error;

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", {
        action,
        duration_ms: duration,
        job_id: jobId,
      });

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // SYNC RESULTS
    if (action === "sync-results" && req.method === "POST") {
      const parsed = await validarCorpo(req, CorpoSyncResults, opcoesContrato);
      if (!parsed.ok) return parsed.resposta;
      const { job_id } = parsed.dados;

      const { data: job } = await supabase
        .from("scrape_jobs")
        .select("*")
        .eq("id", job_id)
        .eq("user_id", userId)
        .single();

      if (!job?.external_id) {
        throw new Error("Job not found or has no external ID");
      }

      // G16-1 / etapa 053: se este job JA tem resultados gravados, a
      // sincronizacao so reconcilia — nao refaz a consulta paga (Places API no
      // caminho `places:` ou download no provedor externo). O caso tipico era o
      // fallback da etapa 052: o create ja pagou a Places API e gravou, e o
      // auto_sync logo em seguida pagava a MESMA busca de novo para chegar ao
      // mesmo resultado.
      const { count: jaGravados } = await supabase
        .from("scrape_results")
        .select("id", { count: "exact", head: true })
        .eq("job_id", job_id);

      if ((jaGravados ?? 0) > 0) {
        await supabase
          .from("scrape_jobs")
          .update({
            results_count: jaGravados,
            status: "completed",
            completed_at: job.completed_at ?? new Date().toISOString(),
          })
          .eq("id", job_id)
          .eq("user_id", userId);

        log.info("sync_results_reconciled", { job_id, results: jaGravados });
        return new Response(
          JSON.stringify({
            companies_created: 0,
            total_results: jaGravados,
            reconciled: true,
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }

      // Item 24: a gravacao vive no helper para servir tambem a automacao.
      const {
        companies_created: companiesCreated,
        total_results: totalResults,
      } = await sincronizaResultadosDoJob(supabase, {
        job: {
          id: job.id,
          external_id: job.external_id,
          name: job.name,
          config: job.config,
          organization_id: job.organization_id,
        },
        userId,
      });

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", {
        action,
        duration_ms: duration,
        companies_created: companiesCreated,
        total_results: totalResults,
      });

      return new Response(
        JSON.stringify({
          companies_created: companiesCreated,
          total_results: totalResults,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // EXPORT — CSV/JSON das empresas de um job (G5)
    if (action === "export" && req.method === "GET") {
      const exportParsed = validarValor(
        {
          id: url.searchParams.get("id") ?? undefined,
          // Ausente ou vazio continua virando csv, como o `|| "csv"` de antes.
          format: url.searchParams.get("format") || undefined,
        },
        ParametrosExport,
        opcoesContrato,
      );
      if (!exportParsed.ok) return exportParsed.resposta;
      const jobId = exportParsed.dados.id;
      const format = exportParsed.dados.format;

      // Confirma que o job pertence ao usuário (RLS backup).
      const { data: job } = await supabase
        .from("scrape_jobs")
        .select("id, name, organization_id")
        .eq("id", jobId)
        .eq("user_id", userId)
        .single();
      if (!job) return badRequest(corsHeaders, { id: "Job not found" });

      const { data: rows } = await supabase
        .from("scrape_results")
        .select(
          "company_id, companies(name, sector, location, website, phone, email, latitude, longitude, place_id, cid, rating, review_count, price_range, business_status, thumbnail_url, google_maps_url, ipc_score)",
        )
        .eq("job_id", jobId);

      const companies = (rows ?? [])
        .map((r: { companies: unknown }) => r.companies)
        .filter(Boolean) as Record<string, unknown>[];

      const safeName = job.name.replace(/[^a-z0-9-_]+/gi, "_").slice(0, 60);

      if (format === "json") {
        return new Response(JSON.stringify(companies, null, 2), {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Content-Disposition": `attachment; filename="${safeName}.json"`,
          },
        });
      }

      const cols = [
        "name",
        "sector",
        "location",
        "website",
        "phone",
        "email",
        "latitude",
        "longitude",
        "place_id",
        "cid",
        "rating",
        "review_count",
        "price_range",
        "business_status",
        "thumbnail_url",
        "google_maps_url",
        "ipc_score",
      ];
      const escape = (v: unknown) => {
        if (v === null || v === undefined) return "";
        // E050: neutraliza formula antes de escapar as aspas.
        const s = sanitizeCell(String(v)).replace(/"/g, '""');
        return /[",\n\r]/.test(s) ? `"${s}"` : s;
      };
      const csv = [
        cols.join(","),
        ...companies.map((c) => cols.map((k) => escape(c[k])).join(",")),
      ].join("\n");

      return new Response(csv, {
        headers: {
          ...corsHeaders,
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeName}.csv"`,
        },
      });
    }

    // GEOCODE (Nominatim pelo servidor)
    //
    // Antes o navegador chamava `nominatim.openstreetmap.org` direto (mapa,
    // AddCompanyDialog, EditCompanyDialog): o IP de cada usuario vazava para um
    // servico de terceiro e o rate limit de 1 req/s era respeitado com
    // `setTimeout(1100)` no cliente, travando a tela por minutos em lote. Aqui
    // o servidor faz a chamada, em sequencia e com cache de processo, e grava
    // lat/lng das empresas do proprio usuario.
    if (action === "geocode" && req.method === "POST") {
      const limite = await checkFunctionRateLimit(supabase, {
        functionName: "gmaps-proxy",
        organizationId: userOrgId,
        userId,
        limitPerHour: LIMITE_GEOCODE_POR_HORA,
      });
      if (limite) {
        return new Response(JSON.stringify(rateLimitResponseBody(limite)), {
          status: limite.status,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Retry-After": limite.retryAfter,
          },
        });
      }

      // Corpo ausente continua valendo como `{}` (era o `.catch(() => ({}))`),
      // e entao o `.refine` do schema e quem recusa.
      const parsed = await validarCorpo(req, CorpoGeocode, {
        ...opcoesContrato,
        corpoVazioComoObjeto: true,
      });
      if (!parsed.ok) return parsed.resposta;

      interface Alvo {
        company_id?: string;
        location: string;
        version?: number;
      }
      const alvos: Alvo[] = [];
      const vistos = new Set<string>();
      const adicionar = (alvo: Alvo) => {
        const chave = alvo.location.trim().toLowerCase();
        if (!chave || vistos.has(chave)) return;
        vistos.add(chave);
        alvos.push(alvo);
      };

      for (const loc of parsed.dados.locations ?? []) {
        adicionar({ location: loc });
      }

      if (parsed.dados.company_ids?.length) {
        let consulta = supabase
          .from("companies")
          .select("id, location, version")
          .in("id", parsed.dados.company_ids);
        // Sem esse filtro um usuario poderia geocodificar (e gravar) empresa
        // de outra organizacao so sabendo o id.
        if (userOrgId) consulta = consulta.eq("organization_id", userOrgId);
        const { data: empresas, error: erroEmpresas } = await consulta;
        if (erroEmpresas) throw new Error(erroEmpresas.message);
        for (const empresa of empresas ?? []) {
          if (!empresa.location) continue;
          adicionar({
            company_id: empresa.id as string,
            location: empresa.location as string,
            version:
              typeof empresa.version === "number"
                ? (empresa.version as number)
                : undefined,
          });
        }
      }

      const resultados: Array<{
        company_id?: string;
        location: string;
        lat: number | null;
        lng: number | null;
      }> = [];
      let gravadas = 0;
      let conflitos = 0;

      for (const alvo of alvos) {
        const coords = await geocodificar(alvo.location);
        resultados.push({ ...alvo, lat: coords?.lat ?? null, lng: coords?.lng ?? null });

        if (!coords || !alvo.company_id) continue;
        // A-119: a gravação leva `version` (o trigger incrementa a cada edição).
        // Se outra pessoa alterou a empresa enquanto a fila rodava, o update casa
        // zero linhas — nada é sobrescrito e a empresa entra em `conflitos`.
        let atualizacao = supabase
          .from("companies")
          .update({ lat: coords.lat, lng: coords.lng })
          .eq("id", alvo.company_id);
        if (userOrgId) atualizacao = atualizacao.eq("organization_id", userOrgId);
        if (typeof alvo.version === "number") {
          atualizacao = atualizacao.eq("version", alvo.version);
        }
        const { data: gravado, error: erroUpdate } = await atualizacao.select("id");
        if (erroUpdate) {
          log.warn("geocode_update_failed", {
            company_id: alvo.company_id,
            error: erroUpdate.message,
          });
          continue;
        }
        if (gravado && gravado.length === 0) {
          conflitos++;
          continue;
        }
        gravadas++;
      }

      log.info("geocode_done", {
        alvos: alvos.length,
        encontrados: resultados.filter((r) => r.lat !== null).length,
        gravadas,
        conflitos,
        duration_ms: Math.round(performance.now() - start),
      });

      return new Response(JSON.stringify({ resultados, gravadas, conflitos }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const duration = Math.round(performance.now() - start);
    // E063: recusa do teto unico da Places API devolve 429/503 com Retry-After,
    // nao o 500 generico.
    const limite = (err as { rateLimit?: FunctionRateLimitDecision }).rateLimit;
    if (limite) {
      log.warn("request_rate_limited", {
        action,
        error: (err as Error).message,
        status: limite.status,
        duration_ms: duration,
      });
      return new Response(JSON.stringify(rateLimitResponseBody(limite)), {
        status: limite.status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Retry-After": limite.retryAfter,
        },
      });
    }
    log.error("request_failed", {
      error: (err as Error).message,
      action,
      duration_ms: duration,
    });
    return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: (err as Error).message, escopo: "gmaps-proxy",
    });;
  }
});
