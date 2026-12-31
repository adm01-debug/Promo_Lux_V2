/**
 * Executa um workflow: cria o run, reivindica o lease e roda as fases e os
 * passos de acao. Extraido da action "run" para que o agendador
 * (`action: "run-scheduled"`, chamado pelo cron com service_role) use
 * exatamente o mesmo caminho do clique do usuario, em vez de uma segunda
 * implementacao que poderia divergir.
 */
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { phaseEnabled } from "../_shared/workflow-phases.ts";
import {
  configDaColeta,
  empresasDaRetomada,
  executarPassosDeAcao,
  idsEmCurso,
  keywordsComLocal,
  normalizarKeywords,
  passosDeAcao,
  perguntaQuemRespondeu,
  type ContextoExecucao,
  type EmpresaDoPasso,
  type EnvioParaEmpresa,
  type ExecutorDePassos,
} from "../_shared/workflow-steps.ts";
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
import { upsertCompanies } from "../_shared/companies-upsert.ts";
import { fetchPlacesComTeto } from "../_shared/places-orcamento.ts";
import { geocodificar } from "../_shared/geocodificador.ts";
import { criadorDeRegistroDeUso } from "../_shared/places-usage.ts";
import { preencherEmailsPorSite } from "../_shared/site-email.ts";
import {
  loadIpcCriteria,
  saveScrapeResults,
} from "../_shared/scrape-results-save.ts";

const GMAPS_API_BASE = "https://gmaps.atomicabr.com.br/api/v1";

/** Reserva do limiar de lead qualificado quando a leitura do banco falha. */
const LIMIAR_QUALIFICADO_PADRAO = 60;

export type ResultadoDaExecucao = {
  run_id: string;
  results: Record<string, unknown>;
  /** E5: o run parou num passo de espera e volta pelo cron de retomada. */
  paused?: boolean;
  waiting_until?: string;
};

type Logador = {
  info: (msg: string, data?: Record<string, unknown>) => void;
  warn: (msg: string, data?: Record<string, unknown>) => void;
  error: (msg: string, data?: Record<string, unknown>) => void;
};

/** Helpers do modulo pai: injetados para nao existirem duas copias. */
export type DependenciasDoMotor = {
  badRequest: (
    corsHeaders: Record<string, string>,
    details: unknown,
  ) => Response;
  forbidden: (corsHeaders: Record<string, string>, message: string) => Response;
  notFound: (corsHeaders: Record<string, string>, message?: string) => Response;
  callerRoleIn: (
    admin: SupabaseClient,
    userId: string,
    organizationId: string,
  ) => Promise<string | null>;
  hasMinRole: (role: string | null, minRole: string) => boolean;
  ipcCriteriaDe: (config: { criteria?: unknown } | null) => unknown;
  IPC_SCORE_COLUMNS: string;
  IPC_SCORE_BATCH: number;
  supabaseUrl: string;
  /** Nota minima de lead qualificado, lida de `ipc_qualified_threshold()`. */
  ipcQualifiedThreshold: (supabase: SupabaseClient) => Promise<number>;
};

/**
 * Preenche o e-mail das empresas que ainda nao tem, buscando no site delas.
 *
 * A Places API nao devolve e-mail — quem devolvia era o scraper externo, entao
 * sem isso o passo `email` do run falhava sempre com "sem destinatario".
 * Best-effort: site fora do ar vira `null` e nao derruba o run.
 */
async function preencherEmailsDaOrg(
  supabase: SupabaseClient,
  organizationId: string,
  empresas: readonly { id: string; website: string | null }[],
  log: Logador,
  rotulo: string,
): Promise<number> {
  const semEmail = empresas.filter((e) => !!e.website);
  if (!semEmail.length) return 0;
  try {
    const { preenchidas } = await preencherEmailsPorSite(
      semEmail,
      async (id, email) => {
        const { error } = await supabase
          .from("companies")
          .update({ email })
          .eq("id", id)
          .eq("organization_id", organizationId);
        return !error;
      },
      { limite: 20, concorrencia: 5, timeoutMs: 5000, maxPaginas: 2 },
    );
    if (preenchidas > 0) log.info(rotulo, { preenchidas, tentadas: semEmail.length });
    return preenchidas;
  } catch (err) {
    log.warn(`${rotulo}_falhou`, {
      error: err instanceof Error ? err.message : String(err),
    });
    return 0;
  }
}

/**
 * Le `public.ipc_qualified_threshold()` uma vez por run. Falha na leitura cai no
 * 60 do front em vez de derrubar a execucao: a contagem pode ficar desatualizada,
 * perder o run inteiro nao pode.
 */
export async function limiarQualificadoDoBanco(
  supabase: SupabaseClient,
): Promise<number> {
  const { data, error } = await supabase.rpc("ipc_qualified_threshold");
  const n = Number(data);
  if (error || !Number.isFinite(n) || n < 0) return LIMIAR_QUALIFICADO_PADRAO;
  return n;
}

export type ContextoDeExecucao = DependenciasDoMotor & {
  supabase: SupabaseClient;
  corsHeaders: Record<string, string>;
  requestId: string;
  log: Logador;
  /** Dono do run. No agendamento e o `user_id` do workflow. */
  userId: string;
  /** JWT de quem pediu. Sem ele os passos caem no service_role. */
  jwtDoUsuario: string | null;
  setRunLease: (lease: unknown) => void;
  obterRunLease: () => unknown;
  setRunContexto: (ctx: {
    workflowId: string;
    workflowName: string | null;
    organizationId: string | null;
  }) => void;
  workflow_id: string;
  recalculate: boolean;
  start: number;
};

/** Quem recebeu e-mail da mesma automação neste prazo não recebe de novo. */
const DIAS_SEM_REPETIR_EMAIL = 30;
const LOTE_DE_CONSULTA = 100;

/** Fim do nome da campanha que o passo de e-mail cria; liga o envio ao run. */
const marcaDoRun = (runId: string) => `#${runId.slice(0, 8)}`;

const nomeDaCampanhaDe = (linha: { campaigns?: unknown }): string => {
  const c = Array.isArray(linha.campaigns) ? linha.campaigns[0] : linha.campaigns;
  return String((c as { name?: unknown } | null)?.name ?? "");
};

/**
 * Preenche `respondeu` em cada empresa a partir das respostas que o
 * `email-poll-replies` grava. Falha na leitura derruba a retomada: seguir sem
 * saber mandaria cobrança para quem já respondeu.
 */
export async function marcarQuemRespondeu(
  supabase: SupabaseClient,
  organizationId: string,
  runId: string,
  empresas: EmpresaDoPasso[],
): Promise<EmpresaDoPasso[]> {
  const ids = empresas
    .map((e) => e.id)
    .filter((id): id is string => typeof id === "string");
  const responderam = new Set<string>();
  for (let i = 0; i < ids.length; i += LOTE_DE_CONSULTA) {
    const { data, error } = await supabase
      .from("campaign_recipients")
      .select("company_id, campaigns!inner(name)")
      .eq("organization_id", organizationId)
      .not("replied_at", "is", null)
      .in("company_id", ids.slice(i, i + LOTE_DE_CONSULTA));
    if (error) throw new Error(`Falha ao ler respostas: ${error.message}`);
    for (const r of data ?? [])
      if (r.company_id && nomeDaCampanhaDe(r).endsWith(marcaDoRun(runId)))
        responderam.add(String(r.company_id));
  }
  return empresas.map((e) => ({
    ...e,
    respondeu: typeof e.id === "string" && responderam.has(e.id),
  }));
}

/** Dados que o executor de passos precisa; iguais no run e na retomada. */
export type DepsDoExecutorDeAcoes = {
  supabase: SupabaseClient;
  workflowOrgId: string;
  userId: string;
  workflow: { organization_id: string; name?: string | null };
  workflow_id: string;
  runId: string;
  jwtDoUsuario: string | null;
  supabaseUrl: string;
  contaEmail: { id: string; email: string } | null;
  log: Logador;
};

/**
 * Monta o executor de passos de acao. Extraido para a retomada do run pausado
 * (E5) usar exatamente o mesmo caminho do run original — uma segunda copia
 * divergiria no dia em que o envio mudasse.
 */
export function montarExecutorDeAcoes(
  deps: DepsDoExecutorDeAcoes,
): ExecutorDePassos {
  const {
    supabase,
    workflowOrgId,
    userId,
    workflow,
    workflow_id,
    runId,
    jwtDoUsuario,
    supabaseUrl,
    contaEmail,
    log,
  } = deps;
  const prefixoDaAutomacao = `Automacao ${workflow.name ?? workflow_id} `;

  /** Destinatarios que esta automacao ja abordou em OUTRO run ha pouco tempo. */
  const jaAbordados = async (emails: string[]): Promise<Set<string>> => {
    const desde = new Date(
      Date.now() - DIAS_SEM_REPETIR_EMAIL * 86_400_000,
    ).toISOString();
    const achados = new Set<string>();
    for (let i = 0; i < emails.length; i += LOTE_DE_CONSULTA) {
      const { data, error } = await supabase
        .from("campaign_recipients")
        .select("email, campaigns!inner(name)")
        .eq("organization_id", workflowOrgId)
        .gte("created_at", desde)
        .in("email", emails.slice(i, i + LOTE_DE_CONSULTA));
      if (error)
        throw new Error(`Falha ao conferir envios anteriores: ${error.message}`);
      for (const r of data ?? []) {
        const nome = nomeDaCampanhaDe(r);
        if (
          nome.startsWith(prefixoDaAutomacao) &&
          !nome.endsWith(marcaDoRun(runId))
        )
          achados.add(String(r.email));
      }
    }
    return achados;
  };

  const criarEnvio = async (
    nomeCampanha: string,
    acao: { assunto: string; corpo: string },
    destinatarios: Record<string, unknown>[],
  ): Promise<void> => {
    // Campanha já ativa: o `campaign-dispatch` é quem fala com Gmail/Graph (token, aquecimento, supressão,
    // rastreio de abertura/clique). Semear um segundo caminho de
    // envio aqui criaria um e-mail que não aparece no relatório.
    const { data: campanha, error: campErro } = await supabase
      .from("campaigns")
      .insert({
        organization_id: workflowOrgId,
        user_id: userId,
        name: nomeCampanha,
        status: "active",
        start_date: new Date().toISOString(),
        sequence: [
          {
            step: 1,
            type: "email",
            subject: acao.assunto,
            body: acao.corpo,
            delay_days: 0,
          },
        ],
      })
      .select("id")
      .single();
    if (campErro || !campanha)
      throw campErro ?? new Error("Falha ao criar o envio");

    const { error: destErro } = await supabase
      .from("campaign_recipients")
      .insert(
        destinatarios.map((d) => ({
          ...d,
          organization_id: workflowOrgId,
          user_id: userId,
          campaign_id: campanha.id,
          status: "pending",
          current_step: 0,
          next_action_at: new Date().toISOString(),
        })),
      );
    if (destErro) throw destErro;

    await fetchComPrazo(
      `${supabaseUrl}/functions/v1/campaign-dispatch`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization:
            jwtDoUsuario ??
            `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        },
        body: JSON.stringify({ campaign_id: campanha.id }),
      },
      { prazoMs: PRAZOS_MS.automacaoExterna, rotulo: "campaign-dispatch" },
    ).catch((err) =>
      log.warn("campaign_dispatch_kick_failed", {
        error: (err as Error).message,
      }),
    );
  };

  return {
    enviarEmailParaTodas: async (envios: EnvioParaEmpresa[]) => {
      if (!contaEmail?.id)
        throw new Error("Nenhuma conta de e-mail conectada para enviar");
      const repetidos = await jaAbordados(envios.map((e) => e.acao.para));
      const novos = envios.filter((e) => !repetidos.has(e.acao.para));
      const nomeCampanha = `${prefixoDaAutomacao}${marcaDoRun(runId)}`;
      const via = `campanha ${nomeCampanha}, conta ${contaEmail.email}`;
      if (novos.length > 0)
        await criarEnvio(
          nomeCampanha,
          novos[0].acao,
          novos.map(({ acao, empresa }) => ({
            company_id: typeof empresa.id === "string" ? empresa.id : null,
            email: acao.para,
            full_name: typeof empresa.name === "string" ? empresa.name : null,
            // Texto ja resolvido para a empresa; vence o da sequencia.
            personalized_subject: acao.assunto,
            personalized_body: acao.corpo,
            personalized_step: 0,
          })),
        );
      return {
        enviados: novos.length,
        jaContatadas: envios.length - novos.length,
        via,
      };
    },
    enviarEmail: async (acao, empresaAlvo) => {
      // Sem provedor conectado o e-mail não sai: registrar como falha
      // honesta é melhor do que o usuário achar que foi enviado.
      if (!contaEmail?.id)
        throw new Error("Nenhuma conta de e-mail conectada para enviar");
      const nomeCampanha = `${prefixoDaAutomacao}${marcaDoRun(runId)}`;
      await criarEnvio(nomeCampanha, acao, [
        {
          company_id:
            typeof empresaAlvo?.id === "string" ? empresaAlvo.id : null,
          email: acao.para,
          full_name:
            typeof empresaAlvo?.name === "string" ? empresaAlvo.name : null,
        },
      ]);

      return `campanha ${nomeCampanha}, conta ${contaEmail.email}`;
    },
    notificar: async (acao) => {
      const { error } = await supabase.from("notifications").insert({
        user_id: userId,
        organization_id: workflow.organization_id,
        type: "automation",
        title: `Automação: ${workflow.name ?? workflow_id}`,
        message: acao.mensagem || "Passo de notificação executado",
        metadata: { deep_link: "/?view=workflows", workflow_id, run_id: runId },
      });
      if (error) throw error;
    },
    entregarWebhook: async (acao) => {
      const destino = await assertSafeOutboundUrl(acao.url);
      if (!destino.safe)
        throw new Error(`URL de destino bloqueada (${destino.reason})`);
      const { data: alvo } = await supabase
        .from("webhooks")
        .select("id")
        .eq("organization_id", workflowOrgId)
        .eq("url", acao.url)
        .is("deleted_at", null)
        .eq("active", true)
        .limit(1)
        .maybeSingle();
      if (!alvo?.id)
        throw new Error("URL não cadastrada em Webhooks desta organização");
      const { error } = await supabase.from("webhook_deliveries").insert({
        organization_id: workflowOrgId,
        user_id: userId,
        webhook_id: alvo.id,
        event: "workflow.step",
        payload: { workflow_id, run_id: runId, body: acao.corpo },
        status: "pending",
        attempts: 0,
        // Sem isto a linha fica NULL e o lote do cron nunca a seleciona.
        next_retry_at: new Date().toISOString(),
      });
      if (error) throw error;
      // Quem entrega e conta tentativas e o webhook-dispatcher (cron), com
      // o mesmo caminho das entregas por evento.
      await fetchComPrazo(
        `${supabaseUrl}/functions/v1/webhook-dispatcher`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization:
              jwtDoUsuario ??
              `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
          },
          body: JSON.stringify({}),
        },
        { prazoMs: PRAZOS_MS.automacaoExterna, rotulo: "webhook-dispatcher" },
      ).catch((err) =>
        log.warn("webhook_dispatch_kick_failed", {
          error: (err as Error).message,
        }),
      );
    },
    marcarTag: async (acao, alvoEmpresas) => {
      const ids = alvoEmpresas
        .map((e) => e.id)
        .filter((id): id is string => typeof id === "string");
      if (ids.length === 0) return 0;
      const { data: atuais } = await supabase
        .from("companies")
        .select("id, raw_data")
        .eq("organization_id", workflowOrgId)
        .in("id", ids);
      let marcadas = 0;
      for (const empresa of atuais ?? []) {
        const meta = (empresa.raw_data ?? {}) as Record<string, unknown>;
        const tags = Array.isArray(meta.tags)
          ? (meta.tags as string[])
          : [];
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
      return `Espera de ${horas}h registrada no run`;
    },
  
  };
}

export async function executarWorkflow(
  exec: ContextoDeExecucao,
): Promise<ResultadoDaExecucao | Response> {
  const {
    supabase,
    corsHeaders,
    requestId,
    log,
    userId,
    jwtDoUsuario,
    setRunLease,
    setRunContexto,
    workflow_id,
    recalculate,
    start,
    badRequest,
    forbidden,
    notFound,
    callerRoleIn,
    hasMinRole,
    ipcCriteriaDe,
    IPC_SCORE_COLUMNS,
    IPC_SCORE_BATCH,
    supabaseUrl,
    ipcQualifiedThreshold,
  } = exec;

  // Beat do lease + registro do passo concluido na trilha de auditoria.
  // Fica aqui, e nao no modulo pai, porque so o run mexe no lease.
  const markStep = async (stepName: string) => {
    const lease = exec.obterRunLease() as {
      runId: string;
      workerId: string;
      step: string | null;
    } | null;
    if (!lease) return;
    lease.step = stepName;
    const { error } = await supabase.rpc("complete_workflow_step", {
      _run_id: lease.runId,
      _worker_id: lease.workerId,
      _step_name: stepName,
      _payload: {},
    });
    if (error)
      log.warn("workflow_step_mark_failed", {
        step: stepName,
        error: error.message,
      });
  };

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
    return forbidden(
      corsHeaders,
      "Requires sdr or admin role in the workflow organization",
    );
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
      current_step: "scrape",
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
        {
          status: 409,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }
    throw runError;
  }

  const { data: claimed, error: claimError } = await supabase.rpc(
    "claim_workflow_run",
    {
      _worker_id: workerId,
      _lease_seconds: 600,
      _run_id: run.id,
    },
  );
  if (claimError) throw claimError;
  const claimRow = Array.isArray(claimed) ? claimed[0] : claimed;
  if (!claimRow) {
    log.info("workflow_run_claim_skipped", { workflow_id, run_id: run.id });
    return new Response(
      JSON.stringify({
        error: "Execução não pôde ser reivindicada",
        code: "run_not_claimable",
      }),
      {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
  setRunLease({ runId: run.id, workerId, step: null });

  await supabase
    .from("workflow_runs")
    .update({ status: "running" })
    .eq("id", run.id);

  setRunContexto({
    workflowId: workflow_id,
    workflowName: workflow.name ?? null,
    organizationId: workflow.organization_id ?? null,
  });
  log.info("workflow_run_start", {
    workflow_id,
    workflow_name: workflow.name,
    run_id: run.id,
    attempt: claimRow.attempt,
  });

  // Audit Log: Execution started
  await supabase.from("audit_logs").insert({
    action: "workflow_execution_started",
    table_name: "workflows",
    record_id: workflow_id,
    actor_id: userId,
    organization_id: workflow.organization_id,
    metadata: { workflow_name: workflow.name },
  });

  // Create run record — feito antes do claim (ver bloco D18 acima).

  await supabase
    .from("workflows")
    .update({ status: "active", last_run_at: new Date().toISOString() })
    .eq("id", workflow_id);

  const config = configDaColeta(workflow.steps, workflow.config);
  const keywordsDoPasso = normalizarKeywords(config.keywords);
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
  await supabase
    .from("workflow_runs")
    .update({ current_step: "scrape" })
    .eq("id", run.id);

  let scrapeJobId: string | null = null;

  const insertStep = async (
    name: string,
    message: string,
    payload?: unknown,
  ) => {
    return await supabase
      .from("automation_steps")
      .insert({
        job_id: scrapeJobId,
        run_id: run.id,
        organization_id: workflow.organization_id,
        name,
        message,
        payload,
        status: "running",
      })
      .select()
      .single();
  };

  const updateStep = async (
    stepId: string,
    status: string,
    message?: string,
    payload?: unknown,
    errorStack?: string,
  ) => {
    return await supabase
      .from("automation_steps")
      .update({
        status,
        message,
        payload,
        error_stack: errorStack,
        completed_at:
          status === "completed" || status === "failed"
            ? new Date().toISOString()
            : null,
      })
      .eq("id", stepId);
  };

  if (!phaseEnabled(workflow.steps, "scrape")) {
    results.scrape = { status: "skipped" };
  } else if (keywordsDoPasso.length === 0) {
    // Buscar so "empresas" trazia firma aleatoria do mundo todo e pagava por isso.
    results.scrape = { status: "skipped", reason: "sem_palavras_chave" };
    const semBusca = await insertStep("Busca de Leads", "Verificando a busca");
    if (semBusca.data)
      await updateStep(
        semBusca.data.id,
        "completed",
        "Nenhuma busca feita: o fluxo não tem palavra-chave configurada",
      );
  } else {
    try {
      const keywords = keywordsComLocal(keywordsDoPasso, config.location);
      // E043/A-074: a cidade vai no texto E vira coordenada de verdade. Mandar
      // "0","0" fixos fazia o provedor procurar no Golfo da Guine (0,0 e uma
      // coordenada valida para ele). Sem geocodificacao, segue so com o texto.
      const lugar = typeof config.location === "string"
        ? config.location.trim()
        : "";
      const coords = lugar ? await geocodificar(lugar) : null;
      const lat = coords ? String(coords.lat) : "";
      const lon = coords ? String(coords.lng) : "";
      const lang = (config.lang as string) || "pt";
      const radius = (config.radius as number) || 10000;
      const depth = (config.depth as number) || 1;
      const emailFlag =
        config.email !== undefined ? Boolean(config.email) : true;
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
            keywords,
            lang,
            radius,
            depth,
            email: emailFlag,
            fast_mode: fastMode,
            zoom: 15,
            lat,
            lon,
            max_time: 480000000000,
            proxies: [],
          },
        })
        .select()
        .single();

      scrapeJobId = scrapeJob?.id ?? null;

      const stepInit = await insertStep(
        "Inicialização",
        "Preparando ambiente e parâmetros de busca",
        { keywords, radius, depth },
      );

      let externalId: string | null = null;
      try {
        const res = await fetch(`${GMAPS_API_BASE}/jobs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: `WF: ${workflow.name}`,
            keywords,
            lang,
            radius,
            depth,
            email: emailFlag,
            fast_mode: fastMode,
            zoom: 15,
            lat,
            lon,
            max_time: 480000000000,
            proxies: [],
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (res.ok) {
          const result = await res.json();
          externalId = result.id || result.ID;
          if (stepInit.data)
            await updateStep(
              stepInit.data.id,
              "completed",
              "Ambiente preparado com sucesso",
              { external_id: externalId },
            );
        } else {
          const errText = await res.text();
          if (stepInit.data)
            await updateStep(
              stepInit.data.id,
              "failed",
              "Falha ao iniciar job externo",
              { status: res.status, error: errText },
            );
        }
      } catch (err) {
        log.error("step_scrape_api_error", {
          error: (err as Error).message,
          workflow_id,
        });
        if (stepInit.data)
          await updateStep(
            stepInit.data.id,
            "failed",
            "Erro de conexão com API externa",
            null,
            (err as Error).stack,
          );
      }

      // Fallback: com o scraper externo fora do ar (404 em qualquer caminho),
      // a Places API entrega o mesmo dado. Sem isto o job morria em `failed`,
      // o enrich nao encontrava nada e o run terminava com 0 empresas.
      let viaPlaces = false;
      let gravadasNoJob = 0;
      let tetoPlacesNoScrape: string | null = null;
      if (!externalId && scrapeJobId) {
        // E063 / O23-teto-places: o teto unico da Places API (240/h por
        // organizacao) e conferido antes da contingencia paga.
        const consulta = await fetchPlacesComTeto(supabase, {
          organizationId: workflow.organization_id,
          userId,
          keywords,
          maxResults: 20,
          lang,
          region: "br",
          onConsulta: criadorDeRegistroDeUso(supabase, workflow.organization_id),
        }).catch(() => null);
        if (consulta?.recusado) {
          tetoPlacesNoScrape = consulta.recusado.status === 429
            ? "Teto de consultas da Places API por hora atingido"
            : "Contador de consultas da Places API indisponivel";
          log.warn("scrape_places_teto_atingido", {
            workflow_id,
            status: consulta.recusado.status,
            current_count: consulta.recusado.currentCount,
            limit: consulta.recusado.limit,
          });
        }
        const lugares = consulta?.linhas;
        if (lugares?.length) {
          externalId = `places:${scrapeJobId}`;
          viaPlaces = true;

          // Grava aqui mesmo: o enrich ja pula job com `scrape_results`, entao
          // repetir a busca la pagaria a Places API duas vezes pela mesma query.
          const { saved } = await saveScrapeResults(supabase, {
            organizationId: workflow.organization_id,
            userId,
            jobId: scrapeJobId,
            rows: lugares,
            ipcCriteria: await loadIpcCriteria(
              supabase,
              userId,
              workflow.organization_id,
            ),
            onRowError: (error, name) =>
              log.warn("company_upsert_failed", { error: error.message, name }),
          });

          const { data: gravadas } = await supabase
            .from("scrape_results")
            .select("company_id")
            .eq("job_id", scrapeJobId);
          for (const g of gravadas ?? []) {
            if (g.company_id) touchedCompanyIds.add(g.company_id as string);
          }
          gravadasNoJob = saved;
          log.info("scrape_places_fallback", { saved, keywords });
        }
      }

      const stepSearch = await insertStep(
        "Busca de Leads",
        "Iniciando busca no Google Maps",
        {
          external_id: externalId,
          ...(tetoPlacesNoScrape
            ? { teto_places: tetoPlacesNoScrape }
            : {}),
        },
      );
      if (tetoPlacesNoScrape && stepSearch.data) {
        await updateStep(
          stepSearch.data.id,
          "failed",
          tetoPlacesNoScrape,
          { external_id: externalId, teto_places: tetoPlacesNoScrape },
        );
      }

      if (scrapeJobId) {
        await supabase
          .from("scrape_jobs")
          .update({
            external_id: externalId,
            status: externalId ? (viaPlaces ? "completed" : "running") : "failed",
            ...(viaPlaces
              ? {
                  results_count: gravadasNoJob,
                  completed_at: new Date().toISOString(),
                }
              : {}),
            ...(tetoPlacesNoScrape
              ? { error_message: tetoPlacesNoScrape }
              : {}),
          })
          .eq("id", scrapeJobId);
      }

      if (externalId && stepSearch.data) {
        await updateStep(
          stepSearch.data.id,
          "completed",
          viaPlaces
            ? "Busca concluída pela Places API (fallback)"
            : "Busca iniciada remotamente",
          { external_id: externalId },
        );
      } else if (stepSearch.data && !tetoPlacesNoScrape) {
        await updateStep(
          stepSearch.data.id,
          "failed",
          "Não foi possível obter ID externo para busca",
        );
      }

      results.scrape = {
        job_id: scrapeJobId,
        external_id: externalId,
        status: externalId ? "submitted" : "failed",
        keywords,
      };
    } catch (err) {
      log.error("step_scrape_error", {
        error: (err as Error).message,
        workflow_id,
      });
      // Etapa 180: a mensagem da exceção fica no log acima, que já carrega
      // `request_id`; o corpo leva só o código e a mesma correlação.
      results.scrape = {
        error: "Falha na etapa de busca.",
        code: "step_scrape_error",
        correlation_id: requestId,
      };
    }
  }

  // ===== STEP 2: ENRICH =====
  await supabase
    .from("workflow_runs")
    .update({ current_step: "enrich" })
    .eq("id", run.id);
  await markStep("scrape");

  let enrichedCount = 0;
  if (!phaseEnabled(workflow.steps, "enrich")) {
    results.enrich = { status: "skipped" };
  } else {
    const stepEnrich = await insertStep(
      "Enriquecimento",
      "Iniciando processamento e extração de dados",
    );
    try {
      const { data: completedJobs } = await supabase
        .from("scrape_jobs")
        .select("id, external_id, config")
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

          // Job do fallback: o scraper externo nunca o viu, entao nao existe
          // download para buscar — os dados vem da Places API.
          if (String(job.external_id).startsWith("places:")) {
            const cfgDoJob = (job.config ?? {}) as {
              keywords?: string[];
              lang?: string;
            };
            // E063 / O23-teto-places: o teto unico da Places API (240/h por
            // organizacao) e conferido antes da consulta paga do enrich.
            const consultaEnrich = await fetchPlacesComTeto(supabase, {
              organizationId: workflowOrgId,
              userId,
              keywords: cfgDoJob.keywords ?? [],
              maxResults: 20,
              lang: cfgDoJob.lang ?? "pt-BR",
              region: "br",
              onConsulta: criadorDeRegistroDeUso(supabase, workflowOrgId),
            }).catch(() => null);
            if (consultaEnrich?.recusado) {
              log.warn("enrich_places_teto_atingido", {
                workflow_id,
                job_id: job.id,
                status: consultaEnrich.recusado.status,
                current_count: consultaEnrich.recusado.currentCount,
                limit: consultaEnrich.recusado.limit,
              });
              continue;
            }
            const lugares = consultaEnrich?.linhas;
            if (!lugares?.length) continue;

            const { saved } = await saveScrapeResults(supabase, {
              organizationId: workflowOrgId,
              userId,
              jobId: job.id,
              rows: lugares,
              ipcCriteria: await loadIpcCriteria(
                supabase,
                userId,
                workflowOrgId,
              ),
              onRowError: (error, name) =>
                log.warn("company_upsert_failed", { error: error.message, name }),
            });

            const { data: gravadas } = await supabase
              .from("scrape_results")
              .select("company_id")
              .eq("job_id", job.id);
            for (const g of gravadas ?? []) {
              if (g.company_id) touchedCompanyIds.add(g.company_id as string);
            }

            // A Places API nao devolve e-mail. Recupera pelo site da empresa.
            const idsDoJob = (gravadas ?? [])
              .map((g) => g.company_id as string)
              .filter(Boolean);
            if (idsDoJob.length) {
              const { data: doJob } = await supabase
                .from("companies")
                .select("id, website, email")
                .in("id", idsDoJob)
                .eq("organization_id", workflowOrgId);
              await preencherEmailsDaOrg(
                supabase,
                workflowOrgId,
                ((doJob ?? []) as { id: string; website: string | null; email: string | null }[])
                  .filter((c) => !c.email?.trim()),
                log,
                "email_do_site_preenchido",
              );
            }

            await supabase
              .from("scrape_jobs")
              .update({ results_count: saved })
              .eq("id", job.id);

            enrichedCount += saved;
            continue;
          }

          try {
            const res = await fetch(
              `${GMAPS_API_BASE}/jobs/${job.external_id}/download`,
              {
                signal: AbortSignal.timeout(15000),
              },
            );
            if (!res.ok) continue;

            const text = await res.text();
            const lines = text.split("\n").filter(Boolean);
            if (lines.length <= 1) continue;

            const headers = lines[0]
              .split(",")
              .map((h: string) => h.trim().replace(/"/g, ""));

            // So deste job: `enrichedCount` acumula os jobs anteriores do laco.
            let gravadasDoJob = 0;
            const batchCompanies: Record<string, unknown>[] = [];
            const batchRawData: Record<string, string>[] = [];

            for (let li = 1; li < lines.length; li++) {
              const values = lines[li]
                .split(",")
                .map((v: string) => v.trim().replace(/"/g, ""));
              const obj: Record<string, string> = {};
              headers.forEach((h: string, i: number) => {
                obj[h] = values[i] || "";
              });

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
              const { data: insertedCompanies, error: insError } =
                await upsertCompanies(supabase, batchCompanies, {
                  hasPlaceId: false,
                });

              if (insError) {
                log.error("bulk_company_insert_failed", {
                  error: insError.message,
                });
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

                const { error: resError } = await supabase
                  .from("scrape_results")
                  .insert(resultsToInsert);
                if (resError)
                  log.error("bulk_results_insert_failed", {
                    error: resError.message,
                  });
                gravadasDoJob = insertedCompanies.length;
                enrichedCount += gravadasDoJob;
                for (const c of insertedCompanies)
                  touchedCompanyIds.add(c.id as string);
              }
            }

            await supabase
              .from("scrape_jobs")
              .update({ results_count: gravadasDoJob })
              .eq("id", job.id);
          } catch (err) {
            log.error("step_enrich_download_error", {
              error: (err as Error).message,
              job_id: job.id,
            });
          }
        }
      }

      // Empresas que ja entraram antes deste recurso nunca passam pelo bloco
      // acima: `enrich` pula job cujos resultados ja existem. Sem esta
      // varredura elas ficariam sem e-mail para sempre.
      //
      // Sorteio e nao "as 20 primeiras": site que nao publica e-mail nunca sai
      // da lista, entao sem rotacao as mesmas 20 seriam tentadas em todo run e
      // as demais nunca seriam alcancadas.
      const { data: semEmailDaOrg } = await supabase
        .from("companies")
        .select("id, website, email")
        .eq("organization_id", workflowOrgId)
        .is("deleted_at", null)
        .not("website", "is", null)
        .limit(200);
      const candidatas = ((
        semEmailDaOrg ?? []
      ) as { id: string; website: string | null; email: string | null }[])
        .filter((c) => !c.email?.trim())
        .sort(() => Math.random() - 0.5)
        .slice(0, 20);
      if (candidatas.length) {
        await preencherEmailsDaOrg(
          supabase,
          workflowOrgId,
          candidatas,
          log,
          "email_do_site_retroativo",
        );
      }

      if (stepEnrich.data)
        await updateStep(
          stepEnrich.data.id,
          "completed",
          `Enriquecimento concluído: ${enrichedCount} empresas processadas`,
          { count: enrichedCount },
        );
      results.enrich = {
        companies_imported: enrichedCount,
        status: "completed",
      };
    } catch (err) {
      log.error("step_enrich_error", {
        error: (err as Error).message,
        workflow_id,
      });
      if (stepEnrich.data)
        await updateStep(
          stepEnrich.data.id,
          "failed",
          "Falha durante enriquecimento",
          null,
          (err as Error).stack,
        );
      results.enrich = {
        error: "Falha na etapa de enriquecimento.",
        code: "step_enrich_error",
        correlation_id: requestId,
      };
    }
  }

  // ===== STEP 3: IPC SCORING =====
  await supabase
    .from("workflow_runs")
    .update({ current_step: "ipc_score" })
    .eq("id", run.id);
  await markStep("enrich");

  let scoredCount = 0;
  if (!phaseEnabled(workflow.steps, "ipc_score")) {
    results.ipc_score = { status: "skipped" };
  } else {
    const stepIPC = await insertStep(
      "Qualificação IPC",
      "Calculando pontuação de leads qualificados",
    );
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
        results.ipc_score = {
          companies_scored: 0,
          status: "completed",
          scope: "no_companies_this_run",
        };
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
          const historicoDoLote: Record<string, unknown>[] = [];
          for (const company of unscoredCompanies) {
            const score = calculateIPCScore(company, criter);

            const { error: notaError } = await supabase
              .from("companies")
              .update({ ipc_score: score })
              .eq("id", company.id)
              .eq("organization_id", workflowOrgId);
            if (notaError) {
              // Mesma postura do recalculate-scores: falha ao gravar a nota de
              // uma empresa nao derruba o run inteiro nem gera historico falso.
              continue;
            }
            // Etapa 098: o mesmo rastro do recalculo manual, com origem
            // "workflow", para a tela de historico nao pular as notas do motor.
            if (company.ipc_score !== score) {
              historicoDoLote.push({
                organization_id: workflowOrgId,
                company_id: company.id,
                score_anterior: company.ipc_score ?? null,
                score_novo: score,
                origem: "workflow",
                actor_id: userId,
              });
            }
            scoredCount++;
          }
          if (historicoDoLote.length > 0) {
            const { error: historicoError } = await supabase
              .from("company_score_history")
              .insert(historicoDoLote);
            // Historico e' trilha, nao o resultado: falha aqui nao desfaz a nota.
            if (historicoError) {
              console.error("score_history_insert_failed", historicoError.message);
            }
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
        const ids = unprocessedResults.map((r) => r.id);
        await supabase
          .from("scrape_results")
          .update({ processed: true })
          .in("id", ids);
      }

      if (stepIPC.data)
        await updateStep(
          stepIPC.data.id,
          "completed",
          `Qualificação concluída: ${scoredCount} empresas pontuadas`,
          { count: scoredCount },
        );
      results.ipc_score = {
        companies_scored: scoredCount,
        status: "completed",
      };
    } catch (err) {
      log.error("step_ipc_score_error", {
        error: (err as Error).message,
        workflow_id,
      });
      if (stepIPC.data)
        await updateStep(
          stepIPC.data.id,
          "failed",
          "Falha durante pontuação IPC",
          null,
          (err as Error).stack,
        );
      results.ipc_score = {
        error: "Falha na etapa de pontuação IPC.",
        code: "step_ipc_score_error",
        correlation_id: requestId,
      };
    }
  }

  // ===== STEP 3.5: PASSOS DE ACAO DO WORKFLOW =====
  // E-mail, espera, condição, notificação, webhook, tag e filtro configurados
  // no editor. Antes eram salvos e ignorados: o run "concluía com sucesso"
  // sem executar nada (item 21 da reverificacao de 2026-12-05).
  const passosDoFluxo = Array.isArray(workflow.steps)
    ? (workflow.steps as Array<Record<string, unknown>>)
    : [];
  const temAcao = passosDoFluxo.some((s) => {
    const t = s?.type;
    return (
      typeof t === "string" && !["scrape", "enrich", "ipc_score"].includes(t)
    );
  });

  if (temAcao) {
    const stepAcoes = await insertStep(
      "Ações do workflow",
      "Executando os passos configurados no editor",
    );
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

      const executor = montarExecutorDeAcoes({
        supabase,
        workflowOrgId,
        userId,
        workflow,
        workflow_id,
        runId: run.id,
        jwtDoUsuario,
        supabaseUrl,
        contaEmail: contaEmail ?? null,
        log,
      });

      const ctxDosPassos: ContextoExecucao = {
        empresas: empresasDoRun,
        variaveis: {},
        emailPadrao,
        condicaoFalsa: false,
      };
      const resultadosDosPassos = await executarPassosDeAcao(
        workflow.steps,
        ctxDosPassos,
        executor,
      );
      const falhos = resultadosDosPassos.filter((r) => r.status === "failed");
      results.steps = resultadosDosPassos;
      const msg = `${resultadosDosPassos.length - falhos.length} passo(s) ok, ${falhos.length} com falha`;
      if (stepAcoes.data) {
        await updateStep(
          stepAcoes.data.id,
          falhos.length > 0 ? "failed" : "completed",
          msg,
          resultadosDosPassos,
          falhos[0]?.message,
        );
      }

      // E5: o run para no passo de espera e volta pelo cron de retomada.
      if (ctxDosPassos.pausadoEm) {
        const pausa = ctxDosPassos.pausadoEm;
        // `paused_company_ids` segue com todas: o total do run conta por ele.
        results.em_curso = idsEmCurso(ctxDosPassos.empresas);
        const restantes = passosDeAcao(workflow.steps).slice(
          pausa.indice + 1,
        );
        const waitingUntil = new Date(
          Date.now() + pausa.aguardar_ms,
        ).toISOString();
        const { error: pausaErro } = await supabase
          .from("workflow_runs")
          .update({
            status: "paused",
            current_step: null,
            waiting_until: waitingUntil,
            paused_step_index: pausa.indice,
            paused_reason: `Espera do passo ${pausa.step_id ?? "wait"}`,
            remaining_steps: restantes,
            paused_company_ids: idsDasAcoes,
            paused_condition_false: ctxDosPassos.condicaoFalsa,
            paused_variables: ctxDosPassos.variaveis,
            results,
            locked_by: null,
            locked_until: null,
            heartbeat_at: null,
          })
          .eq("id", run.id);
        if (pausaErro) throw pausaErro;

        await supabase.from("workflow_run_events").insert({
          run_id: run.id,
          organization_id: workflowOrgId,
          event_type: "run_paused",
          step_name: pausa.step_id ?? "wait",
          dedupe_key: `run_paused:${pausa.indice}:${waitingUntil}`,
          payload: {
            aguardar_ms: pausa.aguardar_ms,
            passos_restantes: restantes.length,
            retomar_em: waitingUntil,
          },
        });

        log.info("workflow_run_paused", {
          workflow_id,
          run_id: run.id,
          aguardar_ms: pausa.aguardar_ms,
          passos_restantes: restantes.length,
          retomar_em: waitingUntil,
        });
        return { run_id: run.id, results, paused: true, waiting_until: waitingUntil };
      }
    } catch (err) {
      log.error("step_acoes_error", {
        error: (err as Error).message,
        workflow_id,
      });
      if (stepAcoes.data)
        await updateStep(
          stepAcoes.data.id,
          "failed",
          "Falha nos passos do workflow",
          null,
          (err as Error).stack,
        );
      results.steps = {
        error: "Falha nos passos do workflow.",
        code: "step_acoes_error",
        correlation_id: requestId,
      };
    }
  }

  // ===== STEP 4: FINALIZE =====
  const stepFinal = await insertStep(
    "Finalização",
    "Sincronizando resultados finais",
  );
  await supabase
    .from("workflow_runs")
    .update({ current_step: "save" })
    .eq("id", run.id);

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

  // Etapa 099: o limiar de "lead qualificado" tem fonte unica no banco
  // (`ipc_qualified_threshold()` = 60, igual ao front). Antes o motor usava 70
  // escrito aqui, entao o mesmo run aparecia com outra contagem na tela.
  const totalQualified = await countInRun(
    await ipcQualifiedThreshold(supabase),
  );
  const totalProcessed = await countInRun();
  const successRate =
    totalProcessed > 0
      ? Math.round((totalQualified / totalProcessed) * 100)
      : 0;

  await supabase
    .from("workflows")
    .update({
      leads_processed: totalProcessed,
      leads_qualified: totalQualified,
      success_rate: successRate,
    })
    .eq("id", workflow_id);

  const summary = {
    total_companies: totalProcessed,
    qualified: totalQualified,
    success_rate: successRate,
  };
  results.summary = summary;

  if (stepFinal.data)
    await updateStep(
      stepFinal.data.id,
      "completed",
      "Execução finalizada com sucesso",
      { total: totalProcessed, qualified: totalQualified },
    );

  await supabase
    .from("workflow_runs")
    .update({
      status: "completed",
      current_step: null,
      results,
      completed_at: new Date().toISOString(),
    })
    .eq("id", run.id);

  await markStep("ipc_score");
  const leaseFinal = exec.obterRunLease() as {
    runId: string;
    workerId: string;
  } | null;
  if (leaseFinal) {
    const { error: finishError } = await supabase.rpc("finish_workflow_run", {
      _run_id: leaseFinal.runId,
      _worker_id: leaseFinal.workerId,
    });
    if (finishError)
      log.warn("workflow_run_finish_failed", { error: finishError.message });
  }

  const duration = Math.round(performance.now() - start);
  log.info("workflow_run_complete", {
    workflow_id,
    run_id: run.id,
    duration_ms: duration,
    enriched: enrichedCount,
    scored: scoredCount,
    qualified: totalQualified,
  });

  // Audit Log: Execution completed
  await supabase.from("audit_logs").insert({
    action: "workflow_execution_completed",
    table_name: "workflows",
    record_id: workflow_id,
    actor_id: userId,
    organization_id: workflow.organization_id,
    metadata: { ...summary, enriched: enrichedCount },
  });

  // Notification/Alert check
  //
  // A-078: era `.maybeSingle()` com filtro so por evento. Quem ligava os dois
  // canais na tela (sino E e-mail) gerava duas linhas ativas, a consulta
  // quebrava com "multiple rows" e o usuario nao recebia nem o aviso no sino.
  // Agora le todos os canais ligados e trata cada um.
  const { data: alertConfigs, error: alertsError } = await supabase
    .from("automation_alerts")
    .select("delivery_method")
    .eq("user_id", userId)
    .eq("event_type", "job_completed")
    .eq("is_active", true);
  if (alertsError)
    log.warn("job_completed_alerts_indisponivel", { error: alertsError.message });

  const canais = new Set(
    ((alertConfigs ?? []) as { delivery_method: string | null }[])
      .map((a) => a.delivery_method)
      .filter((m): m is string => !!m),
  );

  if (canais.size > 0) {
    log.info("trigger_alert", {
      type: "job_completed",
      user_id: userId,
      canais: [...canais].join(","),
    });

    const titulo = "Automacao concluida";
    const resumo = `A automacao "${workflow.name ?? workflow_id}" terminou: ${totalQualified} lead(s) qualificado(s) de ${totalProcessed} processado(s).`;

    // organization_id explicito: este cliente roda com service_role (sem
    // JWT), entao o DEFAULT default_org_for_current_user() devolveria NULL
    // e o NOT NULL da coluna derrubaria o insert.
    const avisarNoSino = async () => {
      const { error: notifyError } = await supabase
        .from("notifications")
        .insert({
          user_id: userId,
          organization_id: workflow.organization_id,
          type: "automation",
          title: titulo,
          message: resumo,
          metadata: {
            deep_link: "/?view=workflows",
            workflow_id,
            run_id: run.id,
            organization_id: workflow.organization_id,
            qualified: totalQualified,
            total: totalProcessed,
          },
        });
      if (notifyError)
        log.warn("job_completed_notify_failed", { error: notifyError.message });
    };

    if (canais.has("in_app")) await avisarNoSino();

    // A-078: a tela grava "push" (o rotulo "Notificacao Push") e o servidor
    // tratava isso como canal sem transporte -- o usuario nao recebia nada. O
    // transporte ja existia (`push-send`, com chaves VAPID e
    // `push_subscriptions`); faltava chamar. Sem navegador inscrito, cai no sino.
    if (canais.has("push")) {
      const resultado = await avisarPorWebPush({
        organizationId: workflow.organization_id,
        userId,
        titulo,
        corpo: resumo,
        url: "/monitoring",
      });
      if (resultado.entregue) {
        log.info("job_completed_push_enviado", { user_id: userId, entregues: resultado.entregues });
      } else {
        log.warn("job_completed_push_falhou", { user_id: userId, motivo: resultado.motivo });
        if (!canais.has("in_app")) await avisarNoSino();
      }
    }

    // A-078: o canal "e-mail" existia na tela e nao existia no servidor. Usa o
    // mesmo transporte do relatorio agendado: a conta conectada da organizacao.
    // Se o envio falhar (conta desconectada, OAuth sem segredo, provedor fora),
    // cai no sino -- ninguem fica sem aviso nenhum.
    if (canais.has("email")) {
      let enviado = false;
      let motivo = "";
      try {
        const conta = await contaDeEnvioDaOrganizacao(
          supabase as unknown as ClienteDeEmail,
          workflow.organization_id,
        );
        if (!conta) {
          motivo = "nenhuma conta de e-mail conectada na organizacao";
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
      } catch (err) {
        motivo = (err as Error).message;
      }
      if (enviado) {
        log.info("job_completed_email_enviado", { user_id: userId });
      } else {
        log.warn("job_completed_email_falhou", { user_id: userId, motivo });
        if (!canais.has("in_app")) await avisarNoSino();
      }
    }
  }

  return { run_id: run.id, results };
}

export type ResultadoDaRetomada = {
  retomados: number;
  pausados_novamente: number;
  falhas: number;
};

type RunPausado = {
  run_id: string;
  workflow_id: string;
  organization_id: string;
  user_id: string | null;
  paused_step_index: number | null;
  remaining_steps: unknown;
  paused_company_ids: string[] | null;
  paused_condition_false: boolean | null;
  paused_variables: Record<string, string> | null;
  results: Record<string, unknown> | null;
};

/**
 * E5: retoma os runs que pararam num passo de espera e ja venceram.
 *
 * Chamada pelo cron (`action: "resume"`) com service_role. Reaproveita o MESMO
 * run — criar um segundo run colidiria com `uq_workflow_runs_one_active` — e o
 * mesmo executor de passos do run original.
 */
export async function retomarRunsPausados(
  supabase: SupabaseClient,
  deps: DependenciasDoMotor,
  log: Logador,
  limite = 10,
): Promise<ResultadoDaRetomada> {
  const resultado: ResultadoDaRetomada = {
    retomados: 0,
    pausados_novamente: 0,
    falhas: 0,
  };

  for (let i = 0; i < limite; i++) {
    const workerId = `resume-${crypto.randomUUID()}`;
    const { data, error } = await supabase.rpc("claim_paused_workflow_run", {
      _worker_id: workerId,
    });
    if (error) {
      log.error("claim_paused_failed", { error: error.message });
      break;
    }
    const alvo = ((data ?? []) as RunPausado[])[0];
    if (!alvo) break;

    const falharRun = async (mensagem: string) => {
      resultado.falhas++;
      await supabase
        .from("workflow_runs")
        .update({
          status: "failed",
          error_message: mensagem.slice(0, 500),
          completed_at: new Date().toISOString(),
          remaining_steps: null,
          waiting_until: null,
          locked_by: null,
          locked_until: null,
        })
        .eq("id", alvo.run_id);
      await supabase.from("workflow_run_events").insert({
        run_id: alvo.run_id,
        organization_id: alvo.organization_id,
        event_type: "run_failed",
        step_name: "acoes",
        dedupe_key: `run_failed:retomada:${Date.now()}`,
        payload: { error: mensagem.slice(0, 500) },
      });
      log.warn("workflow_run_resume_failed", {
        run_id: alvo.run_id,
        error: mensagem,
      });
    };

    try {
      const { data: workflow } = await supabase
        .from("workflows")
        .select("id, name, organization_id")
        .eq("id", alvo.workflow_id)
        .maybeSingle();
      if (!workflow) {
        await falharRun("Workflow do run pausado não existe mais");
        continue;
      }

      const ids = Array.isArray(alvo.paused_company_ids)
        ? alvo.paused_company_ids.filter(
            (id): id is string => typeof id === "string",
          )
        : [];
      let empresas: EmpresaDoPasso[] = [];
      if (ids.length > 0) {
        const { data: empresasData } = await supabase
          .from("companies")
          .select("*")
          .eq("organization_id", alvo.organization_id)
          .is("deleted_at", null)
          .in("id", ids);
        const porId = new Map(
          (empresasData ?? []).map((e) => [String(e.id), e]),
        );
        empresas = ids
          .map((id) => porId.get(id))
          .filter((e): e is Record<string, unknown> => !!e) as EmpresaDoPasso[];
      }

      const { data: contaEmail } = alvo.user_id
        ? await supabase
            .from("email_accounts")
            .select("id, email")
            .eq("user_id", alvo.user_id)
            .eq("active", true)
            .is("reconnect_required", false)
            .limit(1)
            .maybeSingle()
        : { data: null };

      const jwtDoUsuario: string | null = null;
      const executor = montarExecutorDeAcoes({
        supabase,
        workflowOrgId: alvo.organization_id,
        userId: alvo.user_id ?? "",
        workflow,
        workflow_id: alvo.workflow_id,
        runId: alvo.run_id,
        jwtDoUsuario,
        supabaseUrl: deps.supabaseUrl,
        contaEmail: contaEmail ?? null,
        log,
      });

      const emCurso = empresasDaRetomada(empresas, alvo.results);
      const ctx: ContextoExecucao = {
        empresas: perguntaQuemRespondeu(alvo.remaining_steps)
          ? await marcarQuemRespondeu(
              supabase,
              alvo.organization_id,
              alvo.run_id,
              emCurso,
            )
          : emCurso,
        variaveis: { ...(alvo.paused_variables ?? {}) },
        emailPadrao: (contaEmail?.email as string | undefined) ?? null,
        condicaoFalsa: !!alvo.paused_condition_false,
      };
      const resultados = await executarPassosDeAcao(
        alvo.remaining_steps,
        ctx,
        executor,
      );

      const acumulados = Array.isArray(alvo.results?.steps)
        ? (alvo.results!.steps as unknown[])
        : [];
      const stepsTodos = [...acumulados, ...resultados];
      const results = {
        ...(alvo.results ?? {}),
        steps: stepsTodos,
        em_curso: idsEmCurso(ctx.empresas),
      };

      if (ctx.pausadoEm) {
        const pausa = ctx.pausadoEm;
        const restantes = passosDeAcao(alvo.remaining_steps).slice(
          pausa.indice + 1,
        );
        const waitingUntil = new Date(
          Date.now() + pausa.aguardar_ms,
        ).toISOString();
        const { error: pausaErro } = await supabase
          .from("workflow_runs")
          .update({
            status: "paused",
            current_step: null,
            waiting_until: waitingUntil,
            paused_step_index: stepsTodos.length - 1,
            paused_reason: `Espera do passo ${pausa.step_id ?? "wait"}`,
            remaining_steps: restantes,
            paused_company_ids: ids,
            paused_condition_false: ctx.condicaoFalsa,
            paused_variables: ctx.variaveis,
            results,
            locked_by: null,
            locked_until: null,
            heartbeat_at: null,
          })
          .eq("id", alvo.run_id);
        if (pausaErro) throw pausaErro;
        await supabase.from("workflow_run_events").insert({
          run_id: alvo.run_id,
          organization_id: alvo.organization_id,
          event_type: "run_paused",
          step_name: pausa.step_id ?? "wait",
          dedupe_key: `run_paused:${stepsTodos.length - 1}:${waitingUntil}`,
          payload: {
            aguardar_ms: pausa.aguardar_ms,
            passos_restantes: restantes.length,
            retomar_em: waitingUntil,
            origem: "retomada",
          },
        });
        resultado.pausados_novamente++;
        log.info("workflow_run_paused_again", {
          run_id: alvo.run_id,
          retomar_em: waitingUntil,
        });
        continue;
      }

      const limiar = await deps.ipcQualifiedThreshold(supabase);
      const totalProcessed = empresas.length;
      const totalQualified = empresas.filter((e) => {
        const nota = Number((e as Record<string, unknown>).ipc_score ?? 0);
        return Number.isFinite(nota) && nota >= limiar;
      }).length;
      const successRate =
        totalProcessed > 0
          ? Math.round((totalQualified / totalProcessed) * 100)
          : 0;

      await supabase
        .from("workflows")
        .update({
          leads_processed: totalProcessed,
          leads_qualified: totalQualified,
          success_rate: successRate,
        })
        .eq("id", alvo.workflow_id);

      const summary = {
        total_companies: totalProcessed,
        qualified: totalQualified,
        success_rate: successRate,
        retomado_apos_espera: true,
      };
      const { error: fimErro } = await supabase
        .from("workflow_runs")
        .update({
          status: "completed",
          current_step: null,
          results: { ...results, summary },
          completed_at: new Date().toISOString(),
          remaining_steps: null,
          waiting_until: null,
          locked_by: null,
          locked_until: null,
        })
        .eq("id", alvo.run_id);
      if (fimErro) throw fimErro;

      await supabase.from("workflow_run_events").insert([
        {
          run_id: alvo.run_id,
          organization_id: alvo.organization_id,
          event_type: "run_resumed",
          step_name: pausa_step_name(alvo.paused_step_index),
          dedupe_key: `run_resumed:${Date.now()}`,
          payload: { passos_executados: resultados.length },
        },
        {
          run_id: alvo.run_id,
          organization_id: alvo.organization_id,
          event_type: "run_completed",
          step_name: "save",
          dedupe_key: `run_completed:retomada:${alvo.run_id}`,
          payload: summary,
        },
      ]);

      resultado.retomados++;
      log.info("workflow_run_resumed_ok", {
        run_id: alvo.run_id,
        workflow_id: alvo.workflow_id,
        passos: resultados.length,
      });
    } catch (err) {
      await falharRun((err as Error).message ?? "Falha na retomada");
    }
  }

  return resultado;
}

function pausa_step_name(indice: number | null): string {
  return indice === null ? "acoes" : `passo_${indice}`;
}
