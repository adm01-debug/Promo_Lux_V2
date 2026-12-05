import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { upsertCompanies } from "../_shared/companies-upsert.ts";
import { phaseEnabled } from "../_shared/workflow-phases.ts";
import { executarPassosDeAcao, type EmpresaDoPasso, type ExecutorDePassos } from "../_shared/workflow-steps.ts";
import { assertSafeOutboundUrl } from "../_shared/ssrf-guard.ts";
import { calculateIPCScore } from "../_shared/domain/ipc/scoring.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";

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
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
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
const ROLE_RANK: Record<string, number> = { viewer: 0, sdr: 1, admin: 2 };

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

function hasMinRole(role: string | null, minRole: string): boolean {
  if (!role) return false;
  return (ROLE_RANK[role] ?? -1) >= (ROLE_RANK[minRole] ?? 99);
}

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

const RecalculateSchema = z.object({
  organization_id: z.string().uuid("Invalid organization_id"),
});

const ActionSchema = z.enum(["list", "create", "run", "retry-step", "toggle-status", "delete", "recalculate-scores"]);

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
  const { data: { user }, error: userError } = await anonClient.auth.getUser();
  if (userError || !user) {
    log.warn("auth_invalid", { error: userError?.message });
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const userId = user.id;
  // Guardado para os passos que chamam outra edge com a identidade do dono
  // do fluxo (o retry logo abaixo ja fazia isso lendo o header).
  const jwtDoUsuario = authHeader;

  const supabase = createClient(supabaseUrl, supabaseKey);

  // D18: lease da execucao corrente. Setado quando o run e reivindicado; usado
  // para batimento de lease por passo e para marcar complete/fail exatamente
  // uma vez, mesmo que uma excecao atravesse o handler.
  let runLease: { runId: string; workerId: string; step: string | null } | null = null;

  // Item 23: o alerta de falha mora no `catch` do handler, fora do bloco do
  // run — precisa saber de quem era a execucao para notificar a pessoa certa.
  let runContext: {
    workflowId: string;
    workflowName: string | null;
    organizationId: string | null;
  } | null = null;

  // Beat do lease + registro do passo concluido na trilha de auditoria.
  const markStep = async (stepName: string) => {
    if (!runLease) return;
    runLease.step = stepName;
    const { error } = await supabase.rpc("complete_workflow_step", {
      _run_id: runLease.runId,
      _worker_id: runLease.workerId,
      _step_name: stepName,
      _payload: {},
    });
    if (error) log.warn("workflow_step_mark_failed", { step: stepName, error: error.message });
  };

  const url = new URL(req.url);
  const actionRaw = url.searchParams.get("action");

  const actionParsed = ActionSchema.safeParse(actionRaw);
  if (!actionParsed.success) {
    return badRequest(corsHeaders, { action: "Must be one of: list, create, run, toggle-status, delete" });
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
        .select("*, workflow_runs(id, status, started_at, completed_at, results)")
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

        const retryRes = await fetch(`${supabaseUrl}/functions/v1/workflow-engine?action=run`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: authHeader },
          body: JSON.stringify({ workflow_id: runRow.workflow_id }),
        });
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
        for (const company of rows) {
          const score = calculateIPCScore(company, criter);
          if (company.ipc_score !== score) {
            const { error } = await supabase.from("companies").update({ ipc_score: score }).eq("id", company.id);
            if (error) {
              log.warn("recalculate_update_failed", { company_id: company.id, error: error.message });
              continue;
            }
            if (sample.length < 10) sample.push({ id: company.id, from: company.ipc_score ?? null, to: score });
            touched++;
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

    // RUN workflow
    if (action === "run" && req.method === "POST") {
      const parsed = RunWorkflowSchema.safeParse(await req.json());
      if (!parsed.success) {
        return badRequest(corsHeaders, parsed.error.flatten().fieldErrors);
      }
      const { workflow_id, recalculate } = parsed.data;
      runContext = { workflowId: workflow_id, workflowName: null, organizationId: null };

      const { data: workflow, error: wfError } = await supabase
        .from("workflows")
        .select("*")
        .eq("id", workflow_id)
        .is("deleted_at", null)
        .maybeSingle();
      if (wfError) throw wfError;
      if (!workflow) return notFound(corsHeaders);

      // service_role ignora RLS: a autorização é revalidada aqui.
      const role = await callerRoleIn(supabase, userId, workflow.organization_id);
      if (!hasMinRole(role, "sdr")) {
        return forbidden(corsHeaders, "Requires sdr or admin role in the workflow organization");
      }

      // D18: um clique duplo (ou o retry do usuario junto com o run em curso)
      // nao pode executar scrape/enrich/score duas vezes. O run e criado em
      // 'pending' e o claim o toma atomicamente com lease: se este worker
      // morrer, outro (ou o proximo clique apos a expiracao) reassume em vez de
      // deixar o run travado em "running".
      const workerId = `${userId}:${crypto.randomUUID()}`;

      const { data: run, error: runError } = await supabase
        .from("workflow_runs")
        .insert({ 
          workflow_id, 
          user_id: userId, 
          organization_id: workflow.organization_id,
          status: "pending", 
          current_step: "scrape" 
        })
        .select()
        .single();
      if (runError) {
        // 23505 = violacao do indice unico parcial uq_workflow_runs_one_active:
        // já existe uma execução viva deste workflow.
        if ((runError as { code?: string }).code === "23505") {
          log.info("workflow_run_contended", { workflow_id });
          return new Response(
            JSON.stringify({
              error: "Já existe uma execução em andamento para este workflow",
              code: "run_in_progress",
            }),
            { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
          );
        }
        throw runError;
      }

      const { data: claimed, error: claimError } = await supabase.rpc("claim_workflow_run", {
        _worker_id: workerId,
        _lease_seconds: 600,
        _run_id: run.id,
      });
      if (claimError) throw claimError;
      const claimRow = Array.isArray(claimed) ? claimed[0] : claimed;
      if (!claimRow) {
        log.info("workflow_run_claim_skipped", { workflow_id, run_id: run.id });
        return new Response(
          JSON.stringify({ error: "Execução não pôde ser reivindicada", code: "run_not_claimable" }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      runLease = { runId: run.id, workerId, step: null };

      await supabase
        .from("workflow_runs")
        .update({ status: "running" })
        .eq("id", run.id);

      runContext = {
        workflowId: workflow_id,
        workflowName: workflow.name ?? null,
        organizationId: workflow.organization_id ?? null,
      };
      log.info("workflow_run_start", { workflow_id, workflow_name: workflow.name, run_id: run.id, attempt: claimRow.attempt });

      // Audit Log: Execution started
      await supabase.from("audit_logs").insert({
        action: "workflow_execution_started",
        table_name: "workflows",
        record_id: workflow_id,
        actor_id: userId,
        organization_id: workflow.organization_id,
        metadata: { workflow_name: workflow.name }
      });

      // Create run record — feito antes do claim (ver bloco D18 acima).

      await supabase
        .from("workflows")
        .update({ status: "active", last_run_at: new Date().toISOString() })
        .eq("id", workflow_id);

      const config = workflow.config as Record<string, unknown>;
      const results: Record<string, unknown> = { summary: {} };

      // A organizacao do fluxo, nao a do usuario que clicou: e o escopo real do
      // dado (etapa 112). Um fluxo da org A jamais pode ler nem pontuar empresas
      // da org B por causa de quem disparou.
      const workflowOrgId = workflow.organization_id as string;

      // Empresas tocadas por ESTA execucao (scrape) e por esta organizacao.
      // Antes o passo IPC varria `ipc_score = 0` da org inteira: pontuava, num
      // fluxo de "restaurantes em Curitiba", empresa de "oficinas em Recife" que
      // outro fluxo acabou de importar e ainda esta sendo enriquecida. O total
      // do run tambem somava a base toda em vez do que ele trouxe.
      const touchedCompanyIds = new Set<string>();

      // ===== STEP 1: SCRAPE =====
      await supabase.from("workflow_runs").update({ current_step: "scrape" }).eq("id", run.id);

      let scrapeJobId: string | null = null;
      
      const insertStep = async (name: string, message: string, payload?: unknown) => {
        return await supabase.from("automation_steps").insert({
          job_id: scrapeJobId,
          run_id: run.id,
          organization_id: workflow.organization_id,
          name,
          message,
          payload,
          status: "running"
        }).select().single();
      };

      const updateStep = async (stepId: string, status: string, message?: string, payload?: unknown, errorStack?: string) => {
        return await supabase.from("automation_steps").update({
          status,
          message,
          payload,
          error_stack: errorStack,
          completed_at: status === 'completed' || status === 'failed' ? new Date().toISOString() : null
        }).eq("id", stepId);
      };

      if (!phaseEnabled(workflow.steps, "scrape")) {
        results.scrape = { status: "skipped" };
      } else {
        try {
          const keywords = (config.keywords as string[]) || ["empresas"];
          const lang = (config.lang as string) || "pt";
          const radius = (config.radius as number) || 10000;
          const depth = (config.depth as number) || 1;
          const emailFlag = config.email !== undefined ? Boolean(config.email) : true;
          const fastMode = Boolean(config.fast_mode);

          const { data: scrapeJob } = await supabase
            .from("scrape_jobs")
            .insert({
              user_id: userId,
              organization_id: workflow.organization_id,
              name: `WF: ${workflow.name}`,
              status: "pending",
              source: "gmaps",
              config: {
                keywords, lang, radius, depth,
                email: emailFlag, fast_mode: fastMode,
                zoom: 15, lat: "0", lon: "0",
                max_time: 480000000000, proxies: [],
              },
            })
            .select()
            .single();

          scrapeJobId = scrapeJob?.id ?? null;

          const stepInit = await insertStep("Inicialização", "Preparando ambiente e parâmetros de busca", { keywords, radius, depth });
        
          let externalId: string | null = null;
          try {
            const res = await fetch(`${GMAPS_API_BASE}/jobs`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name: `WF: ${workflow.name}`,
                keywords, lang, radius, depth,
                email: emailFlag, fast_mode: fastMode,
                zoom: 15, lat: "0", lon: "0",
                max_time: 480000000000, proxies: [],
              }),
              signal: AbortSignal.timeout(10000),
            });
            if (res.ok) {
              const result = await res.json();
              externalId = result.id || result.ID;
              if (stepInit.data) await updateStep(stepInit.data.id, "completed", "Ambiente preparado com sucesso", { external_id: externalId });
            } else {
              const errText = await res.text();
              if (stepInit.data) await updateStep(stepInit.data.id, "failed", "Falha ao iniciar job externo", { status: res.status, error: errText });
            }
          } catch (err) {
            log.error("step_scrape_api_error", { error: (err as Error).message, workflow_id });
            if (stepInit.data) await updateStep(stepInit.data.id, "failed", "Erro de conexão com API externa", null, (err as Error).stack);
          }

          const stepSearch = await insertStep("Busca de Leads", "Iniciando busca no Google Maps", { external_id: externalId });

          if (scrapeJobId) {
            await supabase
              .from("scrape_jobs")
              .update({ external_id: externalId, status: externalId ? "running" : "failed" })
              .eq("id", scrapeJobId);
          }

          if (externalId && stepSearch.data) {
            await updateStep(stepSearch.data.id, "completed", "Busca iniciada remotamente", { external_id: externalId });
          } else if (stepSearch.data) {
            await updateStep(stepSearch.data.id, "failed", "Não foi possível obter ID externo para busca");
          }

          results.scrape = {
            job_id: scrapeJobId,
            external_id: externalId,
            status: externalId ? "submitted" : "failed",
            keywords,
          };
        } catch (err) {
          log.error("step_scrape_error", { error: (err as Error).message, workflow_id });
          // Etapa 180: a mensagem da exceção fica no log acima, que já carrega
          // `request_id`; o corpo leva só o código e a mesma correlação.
          results.scrape = { error: "Falha na etapa de busca.", code: "step_scrape_error", correlation_id: requestId };
        }
      }

      // ===== STEP 2: ENRICH =====
      await supabase.from("workflow_runs").update({ current_step: "enrich" }).eq("id", run.id);
      await markStep("scrape");

      let enrichedCount = 0;
      if (!phaseEnabled(workflow.steps, "enrich")) {
        results.enrich = { status: "skipped" };
      } else {

        const stepEnrich = await insertStep("Enriquecimento", "Iniciando processamento e extração de dados");
        try {
          const { data: completedJobs } = await supabase
            .from("scrape_jobs")
            .select("id, external_id")
            .eq("status", "completed")
            .eq("source", "gmaps")
            .eq("organization_id", workflowOrgId)
            .order("created_at", { ascending: false })
            .limit(5);

          if (completedJobs) {
            for (const job of completedJobs) {
              if (!job.external_id) continue;

              const { count } = await supabase
                .from("scrape_results")
                .select("id", { count: "exact", head: true })
                .eq("job_id", job.id);

              if ((count || 0) > 0) continue;

              try {
                const res = await fetch(`${GMAPS_API_BASE}/jobs/${job.external_id}/download`, {
                  signal: AbortSignal.timeout(15000),
                });
                if (!res.ok) continue;

                const text = await res.text();
                const lines = text.split("\n").filter(Boolean);
                if (lines.length <= 1) continue;

                const headers = lines[0].split(",").map((h: string) => h.trim().replace(/"/g, ""));

                const batchCompanies: Record<string, unknown>[] = [];
                const batchRawData: Record<string, string>[] = [];

                for (let li = 1; li < lines.length; li++) {
                  const values = lines[li].split(",").map((v: string) => v.trim().replace(/"/g, ""));
                  const obj: Record<string, string> = {};
                  headers.forEach((h: string, i: number) => { obj[h] = values[i] || ""; });

                  batchCompanies.push({
                    user_id: userId,
                    organization_id: workflowOrgId,
                    name: obj.name || obj.title || "Unknown",
                    sector: obj.category || obj.type || "Não classificado",
                    location: obj.address || obj.city || "",
                    website: obj.website || obj.web_site || "",
                    phone: obj.phone || "",
                    email: obj.email || "",
                    source: "gmaps",
                    enriched: !!(obj.email || obj.phone),
                    raw_data: obj,
                  });
                  batchRawData.push(obj);
                }

                if (batchCompanies.length > 0) {
                  // upsert (não insert): um único name+source repetido no lote —
                  // ou já existente na org — antes abortava o INSERT inteiro por
                  // violar a constraint única, descartando silenciosamente todo o
                  // resto do lote (0 empresas importadas, só logado). Upsert com
                  // onConflict mescla a duplicata em vez de derrubar o lote.
                  // upsertCompanies resolve o indice unico que o banco alvo
                  // realmente tem. Fixar onConflict aqui quebrava em 42P10 quando
                  // o schema estava com indice parcial e o lote inteiro era
                  // descartado (0 empresas importadas, so logado).
                  const { data: insertedCompanies, error: insError } = await upsertCompanies(
                    supabase,
                    batchCompanies,
                    { hasPlaceId: false },
                  );

                  if (insError) {
                    log.error("bulk_company_insert_failed", { error: insError.message });
                    continue;
                  }

                  if (insertedCompanies) {
                    const resultsToInsert = insertedCompanies.map((c, idx) => ({
                      user_id: userId,
                      organization_id: workflowOrgId,
                      job_id: job.id,
                      company_id: c.id,
                      raw_data: batchRawData[idx],
                      processed: false,
                    }));

                    const { error: resError } = await supabase.from("scrape_results").insert(resultsToInsert);
                    if (resError) log.error("bulk_results_insert_failed", { error: resError.message });
                    enrichedCount += insertedCompanies.length;
                    for (const c of insertedCompanies) touchedCompanyIds.add(c.id as string);
                  }
                }

                await supabase
                  .from("scrape_jobs")
                  .update({ results_count: enrichedCount })
                  .eq("id", job.id);
              } catch (err) {
                log.error("step_enrich_download_error", { error: (err as Error).message, job_id: job.id });
              }
            }
          }

          if (stepEnrich.data) await updateStep(stepEnrich.data.id, "completed", `Enriquecimento concluído: ${enrichedCount} empresas processadas`, { count: enrichedCount });
          results.enrich = { companies_imported: enrichedCount, status: "completed" };
        } catch (err) {
          log.error("step_enrich_error", { error: (err as Error).message, workflow_id });
          if (stepEnrich.data) await updateStep(stepEnrich.data.id, "failed", "Falha durante enriquecimento", null, (err as Error).stack);
          results.enrich = { error: "Falha na etapa de enriquecimento.", code: "step_enrich_error", correlation_id: requestId };
        }
      }

      // ===== STEP 3: IPC SCORING =====
      await supabase.from("workflow_runs").update({ current_step: "ipc_score" }).eq("id", run.id);
      await markStep("enrich");

      let scoredCount = 0;
      if (!phaseEnabled(workflow.steps, "ipc_score")) {
        results.ipc_score = { status: "skipped" };
      } else {

        const stepIPC = await insertStep("Qualificação IPC", "Calculando pontuação de leads qualificados");
        try {
          const { data: ipcConfig } = await supabase
            .from("ipc_config")
            .select("*")
            .eq("is_active", true)
            .eq("organization_id", workflow.organization_id)
            .limit(1)
            .maybeSingle();

          const criter = ipcCriteriaDe(ipcConfig);

          const idsThisRun = Array.from(touchedCompanyIds);

          if (!recalculate && idsThisRun.length === 0) {
            // Nada foi importado nesta execucao: nao ha o que pontuar. Antes o
            // motor varria a org inteira e "pontuava" trabalho de outro fluxo.
            results.ipc_score = { companies_scored: 0, status: "completed", scope: "no_companies_this_run" };
          } else {
            let scoreQuery = supabase
              .from("companies")
              .select("*")
              .eq("organization_id", workflowOrgId)
              .is("deleted_at", null)
              .limit(IPC_SCORE_BATCH);
            // `recalculate` (etapa 098) continua valendo a organizacao inteira: e
            // o pedido explicito de reavaliar tudo. Sem ele, so as empresas deste
            // run, e nunca as de outra organizacao.
            if (!recalculate) scoreQuery = scoreQuery.in("id", idsThisRun);

            const { data: unscoredCompanies } = await scoreQuery;

            if (unscoredCompanies) {
              for (const company of unscoredCompanies) {
                const score = calculateIPCScore(company, criter);

                await supabase
                  .from("companies")
                  .update({ ipc_score: score })
                  .eq("id", company.id)
                  .eq("organization_id", workflowOrgId);
                scoredCount++;
              }
            }
          }

          const { data: unprocessedResults } = await supabase
            .from("scrape_results")
            .select("id")
            .eq("processed", false)
            .eq("organization_id", workflowOrgId)
            .limit(500);

          if (unprocessedResults && unprocessedResults.length > 0) {
            const ids = unprocessedResults.map(r => r.id);
            await supabase.from("scrape_results").update({ processed: true }).in("id", ids);
          }

          if (stepIPC.data) await updateStep(stepIPC.data.id, "completed", `Qualificação concluída: ${scoredCount} empresas pontuadas`, { count: scoredCount });
          results.ipc_score = { companies_scored: scoredCount, status: "completed" };
        } catch (err) {
          log.error("step_ipc_score_error", { error: (err as Error).message, workflow_id });
          if (stepIPC.data) await updateStep(stepIPC.data.id, "failed", "Falha durante pontuação IPC", null, (err as Error).stack);
          results.ipc_score = { error: "Falha na etapa de pontuação IPC.", code: "step_ipc_score_error", correlation_id: requestId };
        }
      }

      // ===== STEP 3.5: PASSOS DE ACAO DO WORKFLOW =====
      // E-mail, espera, condição, notificação, webhook, tag e filtro configurados
      // no editor. Antes eram salvos e ignorados: o run "concluía com sucesso"
      // sem executar nada (item 21 da reverificacao de 2026-12-05).
      const passosDoFluxo = Array.isArray(workflow.steps) ? workflow.steps as Array<Record<string, unknown>> : [];
      const temAcao = passosDoFluxo.some((s) => {
        const t = s?.type;
        return typeof t === "string" && !["scrape", "enrich", "ipc_score"].includes(t);
      });

      if (temAcao) {
        const stepAcoes = await insertStep("Ações do workflow", "Executando os passos configurados no editor");
        try {
          const idsDasAcoes = Array.from(touchedCompanyIds);
          let empresasDoRun: EmpresaDoPasso[] = [];
          if (idsDasAcoes.length > 0) {
            const { data: empresasData } = await supabase
              .from("companies")
              .select("*")
              .eq("organization_id", workflowOrgId)
              .is("deleted_at", null)
              .in("id", idsDasAcoes);
            empresasDoRun = (empresasData ?? []) as EmpresaDoPasso[];
          }

          const { data: contaEmail } = await supabase
            .from("email_accounts")
            .select("id, email")
            .eq("user_id", userId)
            .eq("active", true)
            .is("reconnect_required", false)
            .limit(1)
            .maybeSingle();
          const emailPadrao = (contaEmail?.email as string | undefined) ?? null;

          const executor: ExecutorDePassos = {
            enviarEmail: async (acao, empresaAlvo) => {
              // Sem provedor conectado o e-mail não sai: registrar como falha
              // honesta é melhor do que o usuário achar que foi enviado.
              if (!contaEmail?.id) throw new Error("Nenhuma conta de e-mail conectada para enviar");
              // Campanha de um destinatário só, já ativa: o `campaign-dispatch`
              // é quem fala com Gmail/Graph (token, aquecimento, supressão,
              // rastreio de abertura/clique). Semear um segundo caminho de
              // envio aqui criaria um e-mail que não aparece no relatório.
              const nomeCampanha = `Automacao ${workflow.name ?? workflow_id} #${run.id.slice(0, 8)}`;
              const { data: campanha, error: campErro } = await supabase
                .from("campaigns")
                .insert({
                  organization_id: workflowOrgId,
                  user_id: userId,
                  name: nomeCampanha,
                  status: "active",
                  start_date: new Date().toISOString(),
                  sequence: [{
                    step: 1,
                    type: "email",
                    subject: acao.assunto,
                    body: acao.corpo,
                    delay_days: 0,
                  }],
                })
                .select("id")
                .single();
              if (campErro || !campanha) throw campErro ?? new Error("Falha ao criar o envio");

              const { error: destErro } = await supabase.from("campaign_recipients").insert({
                organization_id: workflowOrgId,
                user_id: userId,
                campaign_id: campanha.id,
                company_id: typeof empresaAlvo?.id === "string" ? empresaAlvo.id : null,
                email: acao.para,
                full_name: typeof empresaAlvo?.name === "string" ? empresaAlvo.name : null,
                status: "pending",
                current_step: 0,
                next_action_at: new Date().toISOString(),
              });
              if (destErro) throw destErro;

              await fetch(`${supabaseUrl}/functions/v1/campaign-dispatch`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: jwtDoUsuario },
                body: JSON.stringify({ campaign_id: campanha.id }),
              }).catch((err) => log.warn("campaign_dispatch_kick_failed", { error: (err as Error).message }));

              return `campanha ${nomeCampanha}, conta ${contaEmail.email}`;
            },
            notificar: async (acao) => {
              const { error } = await supabase.from("notifications").insert({
                user_id: userId,
                organization_id: workflow.organization_id,
                type: "automation",
                title: `Automação: ${workflow.name ?? workflow_id}`,
                message: acao.mensagem || "Passo de notificação executado",
                metadata: { workflow_id, run_id: run.id },
              });
              if (error) throw error;
            },
            entregarWebhook: async (acao) => {
              const destino = await assertSafeOutboundUrl(acao.url);
              const { data: alvo } = await supabase
                .from("webhooks")
                .select("id")
                .eq("organization_id", workflowOrgId)
                .eq("url", destino.toString())
                .is("deleted_at", null)
                .eq("active", true)
                .limit(1)
                .maybeSingle();
              if (!alvo?.id) throw new Error("URL não cadastrada em Webhooks desta organização");
              const { error } = await supabase.from("webhook_deliveries").insert({
                organization_id: workflowOrgId,
                user_id: userId,
                webhook_id: alvo.id,
                event: "workflow.step",
                payload: { workflow_id, run_id: run.id, body: acao.corpo },
                status: "pending",
                attempts: 0,
              });
              if (error) throw error;
              // Quem entrega e conta tentativas e o webhook-dispatcher (cron), com
              // o mesmo caminho das entregas por evento.
              await fetch(`${supabaseUrl}/functions/v1/webhook-dispatcher`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: jwtDoUsuario },
                body: JSON.stringify({}),
              }).catch((err) => log.warn("webhook_dispatch_kick_failed", { error: (err as Error).message }));
            },
            marcarTag: async (acao, alvoEmpresas) => {
              const ids = alvoEmpresas.map((e) => e.id).filter((id): id is string => typeof id === "string");
              if (ids.length === 0) return 0;
              const { data: atuais } = await supabase
                .from("companies")
                .select("id, raw_data")
                .eq("organization_id", workflowOrgId)
                .in("id", ids);
              let marcadas = 0;
              for (const empresa of atuais ?? []) {
                const meta = ((empresa.raw_data ?? {}) as Record<string, unknown>);
                const tags = Array.isArray(meta.tags) ? (meta.tags as string[]) : [];
                if (tags.includes(acao.tag)) continue;
                const { error } = await supabase
                  .from("companies")
                  .update({ raw_data: { ...meta, tags: [...tags, acao.tag] } })
                  .eq("id", empresa.id)
                  .eq("organization_id", workflowOrgId);
                if (!error) marcadas++;
              }
              return marcadas;
            },
            esperar: async (ms) => {
              const horas = Math.round((ms / 3_600_000) * 10) / 10;
              return `Espera de ${horas}h registrada no run; o passo seguinte roda agora`;
            },
          };

          const resultadosDosPassos = await executarPassosDeAcao(
            workflow.steps,
            { empresas: empresasDoRun, variaveis: {}, emailPadrao, condicaoFalsa: false },
            executor,
          );
          const falhos = resultadosDosPassos.filter((r) => r.status === "failed");
          results.steps = resultadosDosPassos;
          const msg = `${resultadosDosPassos.length - falhos.length} passo(s) ok, ${falhos.length} com falha`;
          if (stepAcoes.data) {
            await updateStep(stepAcoes.data.id, falhos.length > 0 ? "failed" : "completed", msg, resultadosDosPassos, falhos[0]?.message);
          }
        } catch (err) {
          log.error("step_acoes_error", { error: (err as Error).message, workflow_id });
          if (stepAcoes.data) await updateStep(stepAcoes.data.id, "failed", "Falha nos passos do workflow", null, (err as Error).stack);
          results.steps = { error: "Falha nos passos do workflow.", code: "step_acoes_error", correlation_id: requestId };
        }
      }

      // ===== STEP 4: FINALIZE =====
      const stepFinal = await insertStep("Finalização", "Sincronizando resultados finais");
      await supabase.from("workflow_runs").update({ current_step: "save" }).eq("id", run.id);

      // O total do run e o que ELE processou, nao a base inteira da organizacao
      // (etapa 112: `success_rate` mostrava a saude do acervo, nao a do fluxo).
      const runCompanyIds = Array.from(touchedCompanyIds);
      const countInRun = async (minScore?: number) => {
        if (runCompanyIds.length === 0) return 0;
        let q = supabase
          .from("companies")
          .select("id", { count: "exact", head: true })
          .eq("organization_id", workflowOrgId)
          .is("deleted_at", null)
          .in("id", runCompanyIds);
        if (minScore !== undefined) q = q.gte("ipc_score", minScore);
        const { count } = await q;
        return count || 0;
      };

      const totalQualified = await countInRun(70);
      const totalProcessed = await countInRun();
      const successRate = totalProcessed > 0
        ? Math.round((totalQualified / totalProcessed) * 100)
        : 0;

      await supabase
        .from("workflows")
        .update({ leads_processed: totalProcessed, leads_qualified: totalQualified, success_rate: successRate })
        .eq("id", workflow_id);

      const summary = { total_companies: totalProcessed, qualified: totalQualified, success_rate: successRate };
      results.summary = summary;

      if (stepFinal.data) await updateStep(stepFinal.data.id, "completed", "Execução finalizada com sucesso", { total: totalProcessed, qualified: totalQualified });

      await supabase
        .from("workflow_runs")
        .update({ status: "completed", current_step: null, results, completed_at: new Date().toISOString() })
        .eq("id", run.id);

      await markStep("ipc_score");
      if (runLease) {
        const { error: finishError } = await supabase.rpc("finish_workflow_run", {
          _run_id: runLease.runId,
          _worker_id: runLease.workerId,
        });
        if (finishError) log.warn("workflow_run_finish_failed", { error: finishError.message });
      }

      const duration = Math.round(performance.now() - start);
      log.info("workflow_run_complete", {
        workflow_id, run_id: run.id, duration_ms: duration,
        enriched: enrichedCount, scored: scoredCount, qualified: totalQualified,
      });

      // Audit Log: Execution completed
      await supabase.from("audit_logs").insert({
        action: "workflow_execution_completed",
        table_name: "workflows",
        record_id: workflow_id,
        actor_id: userId,
        organization_id: workflow.organization_id,
        metadata: { ...summary, enriched: enrichedCount }
      });

      // Notification/Alert check
      const { data: alertConfig } = await supabase
        .from("automation_alerts")
        .select("*")
        .eq("user_id", userId)
        .eq("event_type", "job_completed")
        .eq("is_active", true)
        .maybeSingle();

      if (alertConfig) {
        log.info("trigger_alert", { type: "job_completed", user_id: userId });
        // Item 23 (reverificacao 2026-12-05): antes so registrava o log, o
        // alerta nunca chegava a ninguem. `in_app` grava em `notifications`,
        // que e a caixa que o usuario ve; `email` fica pendente de provedor.
        if (alertConfig.delivery_method === "in_app") {
          // organization_id explicito: este cliente roda com service_role (sem
          // JWT), entao o DEFAULT default_org_for_current_user() devolveria NULL
          // e o NOT NULL da coluna derrubaria o insert.
          const { error: notifyError } = await supabase.from("notifications").insert({
            user_id: userId,
            organization_id: workflow.organization_id,
            type: "automation",
            title: "Automacao concluida",
            message: `A automacao "${workflow.name ?? workflow_id}" terminou: ${totalQualified} lead(s) qualificado(s) de ${totalProcessed} processado(s).`,
            metadata: {
              workflow_id,
              run_id: run.id,
              organization_id: workflow.organization_id,
              qualified: totalQualified,
              total: totalProcessed,
            },
          });
          if (notifyError) log.warn("job_completed_notify_failed", { error: notifyError.message });
        } else {
          log.info("alert_channel_sem_transporte", {
            type: "job_completed", delivery_method: alertConfig.delivery_method,
          });
        }
      }

      return new Response(JSON.stringify({ run_id: run.id, results }), {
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
      const { data: alertConfig } = await supabase
        .from("automation_alerts")
        .select("*")
        .eq("user_id", userId)
        .eq("event_type", "job_failed")
        .eq("is_active", true)
        .maybeSingle();
      
      if (alertConfig) {
        // Item 23: mesma lacuna do sucesso — o alerta de falha tambem virou
        // notificacao de verdade. O erro nao e detalhado para nao vazar host
        // ou nome de tabela; a correlacao aponta o log certo.
        if (alertConfig.delivery_method === "in_app") {
          const { error: notifyError } = await supabase.from("notifications").insert({
            user_id: userId,
            type: "automation",
            title: "Automacao falhou",
            message: `A automacao "${runContext?.workflowName ?? runContext?.workflowId ?? "desconhecida"}" falhou. Codigo de correlacao: ${requestId}.`,
            metadata: {
              workflow_id: runContext?.workflowId ?? null,
              organization_id: runContext?.organizationId ?? null,
              correlation_id: requestId,
            },
          });
          if (notifyError) log.warn("job_failed_notify_failed", { error: notifyError.message });
        } else {
          log.info("alert_channel_sem_transporte", {
            type: "job_failed", delivery_method: alertConfig.delivery_method,
          });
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
