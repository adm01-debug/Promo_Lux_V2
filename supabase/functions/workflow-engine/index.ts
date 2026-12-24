import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { upsertCompanies } from "../_shared/companies-upsert.ts";
import { phaseEnabled } from "../_shared/workflow-phases.ts";
import { assertSafeOutboundUrl } from "../_shared/ssrf-guard.ts";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import {
  contaDeEnvioDaOrganizacao,
  enviarEmail,
  garantirTokenValido,
  type ClienteDeEmail,
} from "../_shared/email-da-organizacao.ts";
import { avisarPorWebPush } from "../_shared/aviso-por-push.ts";
import { calculateIPCScore } from "../_shared/domain/ipc/scoring.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import {
  executarWorkflow,
  limiarQualificadoDoBanco,
  retomarRunsPausados,
  type DependenciasDoMotor,
} from "./execucao.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { workflowsProntosParaAgenda } from "./agenda.ts";
import { hasMinRole } from "../_shared/role-rank.ts";
import {
  EVENTOS_DE_WORKFLOW,
  MAX_DISPAROS_POR_EVENTO,
  MAX_GATILHOS,
  workflowsGatilhados,
  type EventoDeWorkflow,
  type LeitorDeWorkflows,
} from "./eventos.ts";
import { CABECALHOS_SDK } from "../_shared/cors.ts";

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
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": `${CABECALHOS_SDK}, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version`,
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Vary": "Origin",
  };
}

// ── Structured Logger ──
function createLogger(requestId: string) {
  const base = { function: "workflow-engine", request_id: requestId };
  return {
    info: (msg: string, data?: Record<string, unknown>) =>
      console.log(JSON.stringify({ ...base, level: "info", msg, ...data, ts: new Date().toISOString() })),
    warn: (msg: string, data?: Record<string, unknown>) =>
      console.warn(JSON.stringify({ ...base, level: "warn", msg, ...data, ts: new Date().toISOString() })),
    error: (msg: string, data?: Record<string, unknown>) =>
      console.error(JSON.stringify({ ...base, level: "error", msg, ...data, ts: new Date().toISOString() })),
  };
}

function badRequest(corsHeaders: Record<string, string>, details: unknown) {
  return new Response(JSON.stringify({ error: "Invalid input", details }), {
    status: 400,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ── Multi-tenant ──
// O client acima usa SERVICE_ROLE_KEY: ele ignora RLS e não tem `auth.uid()`,
// então o DEFAULT public.default_org_for_current_user() da coluna
// organization_id resolve para NULL e o INSERT viola o NOT NULL. Além disso,
// filtrar por user_id impedia um membro de executar/editar workflow criado por
// outro membro da mesma organização. A autorização real é: o chamador precisa
// ser membro da organização dona da linha, e o papel dele na organização define
// o que pode fazer (mesmas regras das policies de workflows.
// Hierarquia do enum app_role: viewer < sdr < manager < admin (ver
// ../_shared/role-rank.ts). Papel desconhecido tem de falhar (?? -1).

interface CallerOrg {
  organization_id: string;
  role: string;
}

/** Organizações do usuário, com o papel dele em cada uma. */
async function listCallerOrgs(admin: SupabaseClient, userId: string): Promise<CallerOrg[]> {
  const { data, error } = await admin
    .from("organization_members")
    .select("organization_id, role, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({
    organization_id: (r as { organization_id: string }).organization_id,
    role: (r as { role: string }).role,
  }));
}

/** Papel do usuário numa organização específica (null = não é membro). */
async function callerRoleIn(admin: SupabaseClient, userId: string, organizationId: string): Promise<string | null> {
  const { data, error } = await admin
    .from("organization_members")
    .select("role")
    .eq("user_id", userId)
    .eq("organization_id", organizationId)
    .maybeSingle();
  if (error || !data) return null;
  return (data as { role: string }).role;
}

// ── Pontuacao IPC ──
// Etapa 095: isto era uma copia da formula, com valores proprios (setor +30/+5,
// local +25/+5, +15/+10 quando nada estava configurado, +5 por volume de
// avaliacoes). A mesma empresa recebia uma nota aqui e outra na raspagem
// (`_shared/scrape-results-save.ts`). A copia saiu; a formula unica vive em
// `_shared/domain/ipc/scoring.ts`, que le tanto `sector`/`location`/
// `raw_data.rating` (colunas de `companies`) quanto `category`/`address`/
// `rating` (mapeamento do GMaps).
//
// `criteria` vai cru para o calculo: ele aceita a lista que a tela grava e o
// objeto legado `{ sectors, locations }` (etapa 093). Sem perfil ativo passa
// `undefined`, que mantem a linha de base de 50 pontos.
function ipcCriteriaDe(config: { criteria?: unknown } | null): unknown {
  return config?.criteria ?? undefined;
}

/** Colunas que a formula le; faltar uma faz a nota divergir do outro caminho. */
const IPC_SCORE_COLUMNS =
  "id, sector, location, email, phone, website, instagram_url, linkedin_url, employees, revenue, rating, raw_data, ipc_score";

const IPC_SCORE_BATCH = 500;
const IPC_RECALC_MAX_BATCHES = 20;

function forbidden(corsHeaders: Record<string, string>, message: string) {
  return new Response(JSON.stringify({ error: message }), {
    status: 403,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function notFound(corsHeaders: Record<string, string>, message = "Workflow not found") {
  return new Response(JSON.stringify({ error: message }), {
    status: 404,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ── Schemas ──

const CreateWorkflowSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional().default(""),
  steps: z.array(z.record(z.unknown())).min(1).max(20),
  config: z.record(z.unknown()).default({}),
  /** Org alvo; se omitida usa a primeira organização do usuário. */
  organization_id: z.string().uuid("Invalid organization_id").optional(),
});

const RunWorkflowSchema = z.object({
  workflow_id: z.string().uuid("Invalid workflow_id"),
  /**
   * Etapa 098: recalcula a pontuacao de empresas ja pontuadas.
   * Padrao `false`: o motor continua pontuando so `ipc_score = 0`, para nao
   * reprocessar 500 empresas em cada execucao agendada.
   */
  recalculate: z.boolean().optional().default(false),
});

const ToggleStatusSchema = z.object({
  workflow_id: z.string().uuid("Invalid workflow_id"),
  new_status: z.enum(["active", "paused", "draft"]),
});

/**
 * Agenda do workflow: `config.schedule_minutes` e o que o agendador
 * (`run-scheduled`) le para decidir a janela entre execucoes. `null` remove a
 * chave e o workflow volta a rodar so pelo botao. Teto de 7 dias.
 */
const UpdateScheduleSchema = z.object({
  workflow_id: z.string().uuid("Invalid workflow_id"),
  /** `0` = so pelo botao; `null` = volta ao padrao do motor (360 min). */
  schedule_minutes: z
    .number()
    .int()
    .min(0)
    .max(10080)
    .refine((m) => m === 0 || m >= 15, { message: "Use 0 (manual) ou pelo menos 15 minutos" })
    .nullable(),
});

const GatilhoEventoSchema = z.object({
  event: z.enum(EVENTOS_DE_WORKFLOW as unknown as [EventoDeWorkflow, ...EventoDeWorkflow[]]),
  filtro: z.record(z.string(), z.string()).optional(),
});

const UpdateTriggersSchema = z.object({
  workflow_id: z.string().uuid("Invalid workflow_id"),
  triggers: z.array(GatilhoEventoSchema).max(MAX_GATILHOS),
});

const EmitirEventoSchema = z.object({
  event: z.enum(EVENTOS_DE_WORKFLOW as unknown as [EventoDeWorkflow, ...EventoDeWorkflow[]]),
  organization_id: z.string().uuid("Invalid organization_id").nullish(),
  contexto: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))
    .optional(),
});

const RecalculateSchema = z.object({
  organization_id: z.string().uuid("Invalid organization_id"),
});

const ActionSchema = z.enum(["list", "create", "run", "run-scheduled", "resume", "retry-step", "toggle-status", "update-schedule", "update-triggers", "emitir-evento", "delete", "recalculate-scores"]);

serve(async (req) => {
  const requestId = crypto.randomUUID();
  const log = createLogger(requestId);
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const start = performance.now();

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  // A action agendada roda pelo cron (pg_cron + net.http_post), que nao tem
  // JWT de usuario: o gate e a credencial de servico. Ler em qualquer ordem.
  const urlDaExecucao = new URL(req.url);
  const acaoDaUrl = urlDaExecucao.searchParams.get("action");
  const ehAgendada = acaoDaUrl === "run-scheduled" || acaoDaUrl === "resume";
  // `emitir-evento` chega por dois caminhos: trigger de banco (net.http_post
  // com credencial de servico, sem JWT) e front (JWT do usuario). Aceita os
  // dois; o handler revalida a organizacao quando ha usuario.
  const ehEventoInterno = acaoDaUrl === "emitir-evento" && isCronAuthorized(req);
  if (ehAgendada && !isCronAuthorized(req)) {
    log.warn("cron_auth_invalid");
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Validate JWT
  const authHeader = req.headers.get("Authorization");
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
  const semUsuario = ehAgendada || ehEventoInterno;
  const { data: { user }, error: userError } = semUsuario ? { data: { user: null }, error: null } : await anonClient.auth.getUser();
  if (!semUsuario && (userError || !user)) {
    log.warn("auth_invalid", { error: userError?.message });
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  // Na execucao agendada o dono do run e o `user_id` do workflow e cada
  // workflow e executado com o seu proprio dono.
  let userId = user?.id ?? "";
  // Guardado para os passos que chamam outra edge com a identidade do dono
  // do fluxo (o retry logo abaixo ja fazia isso lendo o header).
  const jwtDoUsuario = authHeader;

  const supabase = createClient(supabaseUrl, supabaseKey);

  // D18: lease da execucao corrente. Setado quando o run e reivindicado; usado
  // para batimento de lease por passo e para marcar complete/fail exatamente
  // uma vez, mesmo que uma excecao atravesse o handler.
  type Lease = { runId: string; workerId: string; step: string | null };
  let runLease = null as Lease | null;

  // Item 23: o alerta de falha mora no `catch` do handler, fora do bloco do
  // run — precisa saber de quem era a execucao para notificar a pessoa certa.
  type ContextoDoRun = { workflowId: string; workflowName: string | null; organizationId: string | null };
  let runContext = null as ContextoDoRun | null;

  // Helpers que a execucao (execucao.ts) reusa em vez de ter copia propria.
  const helpersDoMotor = (): DependenciasDoMotor => ({
    badRequest, forbidden, notFound, callerRoleIn, hasMinRole,
    ipcCriteriaDe, IPC_SCORE_COLUMNS, IPC_SCORE_BATCH, supabaseUrl,
    ipcQualifiedThreshold: limiarQualificadoDoBanco,
  });

  const url = new URL(req.url);
  const actionRaw = url.searchParams.get("action");

  const actionParsed = ActionSchema.safeParse(actionRaw);
  if (!actionParsed.success) {
    return badRequest(corsHeaders, { action: "Must be one of: list, create, run, toggle-status, update-schedule, update-triggers, emitir-evento, delete" });
  }
  const action = actionParsed.data;

  log.info("request_start", { method: req.method, action, user_id: userId });

  try {
    // LIST workflows
    if (action === "list" && req.method === "GET") {
      const orgs = await listCallerOrgs(supabase, userId);
      if (orgs.length === 0) {
        return new Response(JSON.stringify([]), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data, error } = await supabase
        .from("workflows")
        .select("*, workflow_runs(id, status, started_at, completed_at, waiting_until, results)")
        .in("organization_id", orgs.map((o) => o.organization_id))
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", { action, duration_ms: duration, count: data?.length ?? 0 });

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // CREATE workflow
    if (action === "create" && req.method === "POST") {
      const parsed = CreateWorkflowSchema.safeParse(await req.json());
      if (!parsed.success) {
        return badRequest(corsHeaders, parsed.error.flatten().fieldErrors);
      }
      const body = parsed.data;

      // organization_id é NOT NULL e o service_role não tem auth.uid(), logo o
      // DEFAULT da coluna retorna NULL. A org vem da requisição (quando enviada)
      // e SEMPRE é validada contra a membership do chamador.
      const orgs = await listCallerOrgs(supabase, userId);
      const requestedOrgId = body.organization_id ?? null;
      const targetOrg = requestedOrgId
        ? orgs.find((o) => o.organization_id === requestedOrgId)
        : orgs[0];

      if (!targetOrg) {
        return forbidden(
          corsHeaders,
          requestedOrgId ? "Not a member of the requested organization" : "User has no organization",
        );
      }
      if (!hasMinRole(targetOrg.role, "sdr")) {
        return forbidden(corsHeaders, "Requires sdr or admin role in the organization");
      }

      const { data, error } = await supabase
        .from("workflows")
        .insert({
          user_id: userId,
          organization_id: targetOrg.organization_id,
          name: body.name,
          description: body.description,
          status: "active",
          steps: body.steps,
          config: body.config,
        })
        .select()
        .single();
      if (error) throw error;

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", { action, duration_ms: duration, workflow_id: data.id });

      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // RETRY step
    if (action === "retry-step" && req.method === "POST") {
      const { step_id } = await req.json();
      if (!step_id) return badRequest(corsHeaders, { step_id: "Required" });

      const { data: step, error: stepError } = await supabase
        .from("automation_steps")
        .select("id, name, job_id, run_id, organization_id")
        .eq("id", step_id)
        .maybeSingle();

      if (stepError) throw stepError;
      if (!step) return notFound(corsHeaders, "Step not found");

      // Steps de workflow pertencem a um run e nao a um scrape_job — o org vem da
      // propria linha, nao do join. `scrape_jobs(...)` vinha null e estourava 500.
      const stepOrgId = step.organization_id;
      if (!stepOrgId) return new Response(JSON.stringify({ error: "Step sem organizacao" }), { status: 422, headers: corsHeaders });

      const { data: membership } = await supabase
        .from("organization_members")
        .select("role")
        .eq("organization_id", stepOrgId)
        .eq("user_id", userId)
        .maybeSingle();

      if (!hasMinRole((membership as { role?: string } | null)?.role ?? null, "sdr")) {
        return forbidden(corsHeaders, "Requires sdr or admin role in the step organization");
      }

      // Steps de workflow (run_id) nao sao consumidos por worker externo:
      // apenas marcar "pending" fazia a UI anunciar "reiniciado" com o
      // trabalho nunca refeito. As fases vivem dentro do action=run, entao
      // reexecutamos o run reaproveitando o token do proprio caller (a
      // autorizacao e revalidada na entrada do run, sem service_role extra).
      if (step.run_id) {
        const { data: runRow, error: runErr } = await supabase
          .from("workflow_runs")
          .select("workflow_id")
          .eq("id", step.run_id)
          .maybeSingle();
        if (runErr) throw runErr;
        if (!runRow?.workflow_id) return notFound(corsHeaders, "Run do step nao encontrado");

        await supabase.from("automation_steps").update({
          status: "pending",
          error_stack: null,
          message: "Reexecucao solicitada pelo usuario",
          started_at: null,
          completed_at: null,
        }).eq("id", step_id);

        const retryRes = await fetchComPrazo(
          `${supabaseUrl}/functions/v1/workflow-engine?action=run`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: authHeader },
            body: JSON.stringify({ workflow_id: runRow.workflow_id }),
          },
          { prazoMs: PRAZOS_MS.automacaoExterna, rotulo: "workflow-engine.retry" },
        );
        const retryBody = await retryRes.json().catch(() => ({}));
        if (!retryRes.ok) {
          return new Response(JSON.stringify({ error: retryBody?.error ?? "Falha ao reexecutar o workflow" }), {
            status: retryRes.status,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        log.info("step_retry_rerun", { step_id, run_id: step.run_id, workflow_id: runRow.workflow_id });
        return new Response(JSON.stringify({ success: true, message: "Workflow reexecutado", run_id: retryBody?.run_id ?? null }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Steps de scrape (job_id) seguem o fluxo do worker externo de gmaps.
      await supabase.from("automation_steps").update({
        status: "pending",
        error_stack: null,
        message: "Reiniciado pelo usuario",
        started_at: new Date().toISOString(),
        completed_at: null
      }).eq("id", step_id);

      log.info("step_retry_triggered", { step_id, step_name: step.name, job_id: step.job_id });

      // D18: devolve o run para a fila para que o proximo claim o reassuma.
      // Antes isto so trocava o status do step e nada reivindicava o trabalho,
      // entao o "reiniciar etapa" nao reiniciava nada de fato.
      const { data: requeued, error: requeueError } = await supabase
        .from("workflow_runs")
        .update({ status: "queued", locked_by: null, locked_until: null, error_message: null })
        .eq("id", step.run_id)
        .in("status", ["failed", "cancelled", "running"])
        .select("id");
      if (requeueError) log.warn("step_retry_requeue_failed", { error: requeueError.message });

      return new Response(JSON.stringify({ success: true, message: "Etapa reiniciada", requeued: requeued?.length ?? 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // RECALCULATE SCORES (etapa 098)
    if (action === "recalculate-scores" && req.method === "POST") {
      const parsed = RecalculateSchema.safeParse(await req.json().catch(() => ({})));
      if (!parsed.success) {
        return badRequest(corsHeaders, parsed.error.flatten().fieldErrors);
      }
      const orgId = parsed.data.organization_id;

      const role = await callerRoleIn(supabase, userId, orgId);
      if (!hasMinRole(role, "sdr")) {
        return forbidden(corsHeaders, "Requires sdr or admin role in the organization");
      }

      const { data: ipcConfig } = await supabase
        .from("ipc_config")
        .select("*")
        .eq("is_active", true)
        .eq("organization_id", orgId)
        .limit(1)
        .maybeSingle();
      const criter = ipcCriteriaDe(ipcConfig);

      let reprocessed = 0;
      let changed = 0;
      let changedBatches = 0;
      const sample: { id: string; from: number | null; to: number }[] = [];

      // Lotes de IPC_SCORE_BATCH com cursor por id: sem cursor, a segunda
      // consulta releria as mesmas 500 primeiras linhas (nada e filtrado pelas
      // ja processadas) e o recalculo de uma base grande nunca terminaria.
      let cursor: string | null = null;
      for (let batch = 0; batch < IPC_RECALC_MAX_BATCHES; batch++) {
        let query = supabase
          .from("companies")
          .select(IPC_SCORE_COLUMNS)
          .eq("organization_id", orgId)
          .is("deleted_at", null)
          .order("id", { ascending: true })
          .limit(IPC_SCORE_BATCH);
        if (cursor) query = query.gt("id", cursor);

        const { data: rows, error: rowsError } = await query;
        if (rowsError) throw rowsError;
        if (!rows || rows.length === 0) break;

        let touched = 0;
        const historicoDoLote: Record<string, unknown>[] = [];
        for (const company of rows) {
          const score = calculateIPCScore(company, criter);
          if (company.ipc_score !== score) {
            const { error } = await supabase.from("companies").update({ ipc_score: score }).eq("id", company.id);
            if (error) {
              log.warn("recalculate_update_failed", { company_id: company.id, error: error.message });
              continue;
            }
            // Etapa 098: guarda a nota trocada para auditar/dese fazer o recalculo.
            historicoDoLote.push({
              organization_id: orgId,
              company_id: company.id,
              score_anterior: company.ipc_score ?? null,
              score_novo: score,
              origem: "recalculo",
              actor_id: userId,
            });
            if (sample.length < 10) sample.push({ id: company.id, from: company.ipc_score ?? null, to: score });
            touched++;
          }
        }
        if (historicoDoLote.length > 0) {
          const { error: historicoError } = await supabase
            .from("company_score_history")
            .insert(historicoDoLote);
          // Historico e' trilha, nao o resultado: falha aqui nao desfaz a nota.
          if (historicoError) {
            log.warn("score_history_insert_failed", {
              organization_id: orgId,
              rows: historicoDoLote.length,
              error: historicoError.message,
            });
          }
        }
        reprocessed += rows.length;
        changed += touched;
        if (touched > 0) changedBatches++;
        cursor = rows[rows.length - 1].id as string;
        if (rows.length < IPC_SCORE_BATCH) break;
      }

      await supabase.from("audit_logs").insert({
        action: "ipc_score_recalculated",
        table_name: "companies",
        record_id: null,
        actor_id: userId,
        organization_id: orgId,
        metadata: { reprocessed, changed, batches_with_change: changedBatches },
      });

      log.info("recalculate_scores_done", { organization_id: orgId, reprocessed, changed });

      return new Response(JSON.stringify({ success: true, reprocessed, changed, unchanged: reprocessed - changed, sample }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // RUN agendado (pg_cron). Diferente da action "run": nao tem JWT de usuario,
    // itera over os workflows `active` e executa cada um com o proprio dono.
    if (action === "run-scheduled" && req.method === "POST") {
      const limite = Math.min(Math.max(Number(urlDaExecucao.searchParams.get("limit")) || 5, 1), 20);
      const prontos = await workflowsProntosParaAgenda(supabase, limite);
      const executados: Array<{ workflow_id: string; run_id?: string; erro?: string }> = [];

      for (const wf of prontos) {
        try {
          userId = wf.user_id as string;
          runLease = null;
          runContext = null;
          const resultado = await executarWorkflow({
            ...helpersDoMotor(),
            supabase, corsHeaders, requestId, log,
            userId: wf.user_id as string,
            jwtDoUsuario: null,
            setRunLease: (l) => { runLease = l as Lease | null; },
            obterRunLease: () => runLease,
            setRunContexto: (c) => { runContext = c; },
            workflow_id: wf.id,
            recalculate: false,
            start: performance.now(),
          });
          if (resultado instanceof Response) {
            const corpo = await resultado.clone().json().catch(() => ({}));
            executados.push({ workflow_id: wf.id, erro: (corpo as { error?: string }).error ?? `http_${resultado.status}` });
          } else {
            executados.push({ workflow_id: wf.id, run_id: resultado.run_id });
          }
        } catch (err) {
          log.error("run_scheduled_workflow_failed", { workflow_id: wf.id, error: (err as Error).message });
          executados.push({ workflow_id: wf.id, erro: (err as Error).message });
        }
      }

      log.info("run_scheduled_done", { candidatos: prontos.length, executados: executados.length });
      return new Response(JSON.stringify({ candidatos: prontos.length, executados }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // RETOMAR RUNS PAUSADOS (E5 — espera real entre passos)
    // Quem chama: cron `workflow-engine-1min`, sempre com service_role. O run
    // pausado volta na hora marcada pelo passo `wait`; nao existe segundo run
    // (o indice unico `uq_workflow_runs_one_active` impede).
    if (action === "resume" && req.method === "POST") {
      const limite = Math.min(
        Math.max(Number(urlDaExecucao.searchParams.get("limit")) || 10, 1),
        50,
      );
      const retomada = await retomarRunsPausados(
        supabase,
        helpersDoMotor(),
        log,
        limite,
      );
      log.info("workflow_resume_done", { ...retomada });
      return new Response(JSON.stringify(retomada), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // EMITIR EVENTO (gatilhos por evento — item E3)
    // Quem chama: trigger de banco (deals/intent_signals/companies via
    // net.http_post) ou o front logo apos a acao que gera o evento.
    if (action === "emitir-evento" && req.method === "POST") {
      const parsed = EmitirEventoSchema.safeParse(await req.json());
      if (!parsed.success) {
        return badRequest(corsHeaders, parsed.error.flatten().fieldErrors);
      }
      const { event } = parsed.data;
      const contexto = (parsed.data.contexto ?? {}) as Record<string, unknown>;

      let organizationId = parsed.data.organization_id ?? null;
      if (userId) {
        const orgs = await listCallerOrgs(supabase, userId);
        if (!organizationId) organizationId = orgs[0]?.organization_id ?? null;
        if (!organizationId) return forbidden(corsHeaders, "User has no organization");
        const membro = orgs.find((o) => o.organization_id === organizationId);
        if (!membro || !hasMinRole(membro.role ?? null, "sdr")) {
          return forbidden(corsHeaders, "Requires sdr or admin role in the organization");
        }
      }
      if (!organizationId) {
        return badRequest(corsHeaders, { organization_id: "Required for internal dispatch" });
      }

      const leitor = supabase as unknown as LeitorDeWorkflows;
      const workflows = await workflowsGatilhados(leitor, organizationId, event, contexto);
      const executados: Array<{ workflow_id: string; run_id?: string; erro?: string }> = [];

      for (const wf of workflows) {
        try {
          userId = wf.user_id as string;
          runLease = null;
          runContext = null;
          const resultado = await executarWorkflow({
            ...helpersDoMotor(),
            supabase, corsHeaders, requestId, log,
            userId: wf.user_id as string,
            jwtDoUsuario: null,
            setRunLease: (l) => { runLease = l as Lease | null; },
            obterRunLease: () => runLease,
            setRunContexto: (c) => { runContext = c; },
            workflow_id: wf.id,
            recalculate: false,
            start: performance.now(),
          });
          if (resultado instanceof Response) {
            const corpo = await resultado.clone().json().catch(() => ({}));
            executados.push({
              workflow_id: wf.id,
              erro: (corpo as { error?: string }).error ?? `http_${resultado.status}`,
            });
          } else {
            executados.push({ workflow_id: wf.id, run_id: resultado.run_id });
          }
        } catch (err) {
          log.error("evento_workflow_failed", {
            workflow_id: wf.id,
            event,
            error: (err as Error).message,
          });
          executados.push({ workflow_id: wf.id, erro: (err as Error).message });
        }
      }

      log.info("evento_dispatch_done", {
        event,
        organization_id: organizationId,
        candidatos: workflows.length,
        teto: MAX_DISPAROS_POR_EVENTO,
      });
      return new Response(
        JSON.stringify({ event, workflows: workflows.length, executados }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // UPDATE TRIGGERS (gatilhos por evento — item E3)
    if (action === "update-triggers" && req.method === "POST") {
      const parsed = UpdateTriggersSchema.safeParse(await req.json());
      if (!parsed.success) {
        return badRequest(corsHeaders, parsed.error.flatten().fieldErrors);
      }
      const { workflow_id, triggers } = parsed.data;

      const { data: wf, error: wfLookupError } = await supabase
        .from("workflows")
        .select("id, organization_id, config")
        .eq("id", workflow_id)
        .is("deleted_at", null)
        .maybeSingle();
      if (wfLookupError) throw wfLookupError;
      if (!wf) return notFound(corsHeaders);

      const role = await callerRoleIn(supabase, userId, wf.organization_id);
      if (!hasMinRole(role, "sdr")) {
        return forbidden(corsHeaders, "Requires sdr or admin role in the workflow organization");
      }

      const config = { ...((wf.config ?? {}) as Record<string, unknown>) };
      if (triggers.length === 0) {
        delete config.triggers;
      } else {
        // Sempre grava `filtro` (mesmo vazio): `normalizarGatilhos` e a UI
        // dependem da mesma forma do objeto.
        config.triggers = triggers.map((g) => ({ event: g.event, filtro: g.filtro ?? {} }));
      }

      const { error } = await supabase
        .from("workflows")
        .update({ config })
        .eq("id", workflow_id);
      if (error) throw error;

      log.info("request_complete", {
        action,
        workflow_id,
        triggers: triggers.length,
        duration_ms: Math.round(performance.now() - start),
      });
      return new Response(JSON.stringify({ success: true, triggers: triggers.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // RUN workflow
    if (action === "run" && req.method === "POST") {
      const parsed = RunWorkflowSchema.safeParse(await req.json());
      if (!parsed.success) {
        return badRequest(corsHeaders, parsed.error.flatten().fieldErrors);
      }
      const { workflow_id, recalculate } = parsed.data;
      const resultado = await executarWorkflow({
        ...helpersDoMotor(),
        supabase, corsHeaders, requestId, log, userId, jwtDoUsuario,
        setRunLease: (l) => { runLease = l as Lease | null; },
        obterRunLease: () => runLease,
        setRunContexto: (c) => { runContext = c; },
        workflow_id,
        recalculate,
        start,
      });
      if (resultado instanceof Response) return resultado;
      return new Response(JSON.stringify(resultado), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // PAUSE / RESUME workflow
    if (action === "toggle-status" && req.method === "POST") {
      const parsed = ToggleStatusSchema.safeParse(await req.json());
      if (!parsed.success) {
        return badRequest(corsHeaders, parsed.error.flatten().fieldErrors);
      }
      const { workflow_id, new_status } = parsed.data;

      const { data: wf, error: wfLookupError } = await supabase
        .from("workflows")
        .select("id, organization_id")
        .eq("id", workflow_id)
        .is("deleted_at", null)
        .maybeSingle();
      if (wfLookupError) throw wfLookupError;
      if (!wf) return notFound(corsHeaders);

      const role = await callerRoleIn(supabase, userId, wf.organization_id);
      if (!hasMinRole(role, "sdr")) {
        return forbidden(corsHeaders, "Requires sdr or admin role in the workflow organization");
      }

      const { error } = await supabase
        .from("workflows")
        .update({ status: new_status })
        .eq("id", workflow_id);
      if (error) throw error;

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", { action, duration_ms: duration, workflow_id, new_status });

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // UPDATE SCHEDULE (agenda do cron `run-scheduled`)
    if (action === "update-schedule" && req.method === "POST") {
      const parsed = UpdateScheduleSchema.safeParse(await req.json());
      if (!parsed.success) {
        return badRequest(corsHeaders, parsed.error.flatten().fieldErrors);
      }
      const { workflow_id, schedule_minutes } = parsed.data;

      const { data: wf, error: wfLookupError } = await supabase
        .from("workflows")
        .select("id, organization_id, config")
        .eq("id", workflow_id)
        .is("deleted_at", null)
        .maybeSingle();
      if (wfLookupError) throw wfLookupError;
      if (!wf) return notFound(corsHeaders);

      const role = await callerRoleIn(supabase, userId, wf.organization_id);
      if (!hasMinRole(role, "sdr")) {
        return forbidden(corsHeaders, "Requires sdr or admin role in the workflow organization");
      }

      const config = { ...((wf.config ?? {}) as Record<string, unknown>) };
      if (schedule_minutes === null) {
        delete config.schedule_minutes;
      } else {
        config.schedule_minutes = schedule_minutes;
      }

      const { error } = await supabase
        .from("workflows")
        .update({ config })
        .eq("id", workflow_id);
      if (error) throw error;

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", { action, duration_ms: duration, workflow_id, schedule_minutes });
      return new Response(JSON.stringify({ success: true, schedule_minutes }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // DELETE workflow
    if (action === "delete" && (req.method === "POST" || req.method === "DELETE")) {
      // A UI chama com DELETE + ?id=; a API antiga mandava POST + { workflow_id }.
      const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
      const workflow_id = body.workflow_id ?? url.searchParams.get("id");
      if (!workflow_id || !z.string().uuid().safeParse(workflow_id).success) {
        return badRequest(corsHeaders, { workflow_id: "Valid UUID required" });
      }

      const { data: wf, error: wfLookupError } = await supabase
        .from("workflows")
        .select("id, organization_id")
        .eq("id", workflow_id)
        .maybeSingle();
      if (wfLookupError) throw wfLookupError;
      if (!wf) return notFound(corsHeaders);

      // DELETE de workflow exige admin da org (mesma regra da policy
      // "Admins delete workflows").
      const role = await callerRoleIn(supabase, userId, wf.organization_id);
      if (!hasMinRole(role, "admin")) {
        return forbidden(corsHeaders, "Requires admin role in the workflow organization");
      }

      // Soft delete (ADR-008): o registro vai para a lixeira por 30 dias em vez
      // de sumir. Hard delete só no expurgo (purge_soft_deleted).
      const { error } = await supabase
        .from("workflows")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", workflow_id);
      if (error) throw error;

      const duration = Math.round(performance.now() - start);
      log.info("request_complete", { action, duration_ms: duration, workflow_id });

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const duration = Math.round(performance.now() - start);
    log.error("request_failed", { error: (err as Error).message, action, duration_ms: duration });

    // D18: sem isso o run fica preso em "running" para sempre quando o handler
    // estoura (timeout, erro de rede, RPC fora). Marca failed e libera o lease;
    // fail_workflow_step pode reenfileirar o run se _retry=true e houver folga.
    if (runLease) {
      try {
        const { error: failError } = await supabase.rpc("fail_workflow_step", {
          _run_id: runLease.runId,
          _worker_id: runLease.workerId,
          _step_name: runLease.step ?? "run",
          _error: (err as Error).message,
          _retry: false,
        });
        if (failError) log.warn("workflow_run_fail_mark_failed", { error: failError.message });
      } catch (_) { /* best-effort: falha ao marcar o run nao deve mascarar o erro original */ }
    }

    // Try to notify failure
    try {
      // A-078: era `.maybeSingle()`. Com os dois canais ligados na tela sao
      // duas linhas ativas, a consulta quebra com "multiple rows" e o usuario
      // nao recebe nem o aviso no sino. Agora le todos os canais ligados.
      const { data: alertConfigs } = await supabase
        .from("automation_alerts")
        .select("delivery_method")
        .eq("user_id", userId)
        .eq("event_type", "job_failed")
        .eq("is_active", true);

      const canais = new Set(
        ((alertConfigs ?? []) as { delivery_method: string | null }[])
          .map((a) => a.delivery_method)
          .filter((m): m is string => !!m),
      );

      if (canais.size > 0) {
        // Item 23: mesma lacuna do sucesso — o alerta de falha tambem virou
        // notificacao de verdade. O erro nao e detalhado para nao vazar host
        // ou nome de tabela; a correlacao aponta o log certo.
        const titulo = "Automacao falhou";
        const resumo = `A automacao "${runContext?.workflowName ?? runContext?.workflowId ?? "desconhecida"}" falhou. Codigo de correlacao: ${requestId}.`;
        const orgDoRun = runContext?.organizationId ?? null;

        const avisarNoSino = async () => {
          // A-032: `organization_id` explicito. Este cliente roda com
          // service_role, entao o DEFAULT `default_org_for_current_user()`
          // devolveria NULL e o NOT NULL da coluna derrubaria o insert.
          if (!orgDoRun) {
            log.warn("job_failed_notify_sem_organizacao", { user_id: userId });
            return;
          }
          const { error: notifyError } = await supabase.from("notifications").insert({
            user_id: userId,
            organization_id: orgDoRun,
            type: "automation",
            title: titulo,
            message: resumo,
            metadata: {
              deep_link: "/?view=workflows",
              workflow_id: runContext?.workflowId ?? null,
              organization_id: orgDoRun,
              correlation_id: requestId,
            },
          });
          if (notifyError) log.warn("job_failed_notify_failed", { error: notifyError.message });
        };

        if (canais.has("in_app")) await avisarNoSino();

        // A-078: a tela grava "push" (o rotulo "Notificacao Push") e o servidor
        // tratava isso como canal sem transporte -- o usuario nao recebia nada.
        // O transporte ja existia (`push-send`, com chaves VAPID e
        // `push_subscriptions`); faltava chamar. Sem inscricao, cai no sino.
        if (canais.has("push")) {
          const resultado = orgDoRun
            ? await avisarPorWebPush({
                organizationId: orgDoRun,
                userId,
                titulo,
                corpo: resumo,
                url: "/monitoring",
              })
            : { entregue: false, entregues: 0, motivo: "run sem organizacao" };
          if (resultado.entregue) {
            log.info("job_failed_push_enviado", { user_id: userId, entregues: resultado.entregues });
          } else {
            log.warn("job_failed_push_falhou", { user_id: userId, motivo: resultado.motivo });
            if (!canais.has("in_app")) await avisarNoSino();
          }
        }

        if (canais.has("email")) {
          let enviado = false;
          let motivo = "";
          try {
            const conta = orgDoRun
              ? await contaDeEnvioDaOrganizacao(supabase as unknown as ClienteDeEmail, orgDoRun)
              : null;
            if (!conta) {
              motivo = orgDoRun
                ? "nenhuma conta de e-mail conectada na organizacao"
                : "run sem organizacao";
            } else {
              const { data: usuario } = await supabase.auth.admin.getUserById(userId);
              const destino = usuario?.user?.email ?? "";
              if (!destino) {
                motivo = "usuario sem e-mail cadastrado";
              } else {
                const fresca = await garantirTokenValido(
                  supabase as unknown as ClienteDeEmail,
                  conta,
                );
                await enviarEmail(
                  fresca,
                  destino,
                  titulo,
                  resumo,
                  `<p>${resumo}</p><p style="color:#999;font-size:12px">Enviado automaticamente pelo LUX IA.</p>`,
                );
                enviado = true;
              }
            }
          } catch (erroEnvio) {
            motivo = (erroEnvio as Error).message;
          }
          if (enviado) {
            log.info("job_failed_email_enviado", { user_id: userId });
          } else {
            log.warn("job_failed_email_falhou", { user_id: userId, motivo });
            if (!canais.has("in_app")) await avisarNoSino();
          }
        }
      }
    } catch (_) { /* best-effort: falha ao disparar alerta não deve mascarar o erro original */ }

    // Etapa 180: a mensagem da exceção (que pode trazer nome de tabela, host
    // ou rastro do Postgres) vai para o log com a correlação `request_id`, que
    // é a mesma devolvida ao cliente em `correlation_id`.
    return respostaDeErro({
      status: 500,
      codigo: "internal_error",
      mensagem: "Erro interno ao processar a requisição.",
      correlacao: requestId,
      detalheInterno: err,
      escopo: "workflow-engine",
      headers: corsHeaders,
    });
  }
});
