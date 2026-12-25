/**
 * Helper único de defesa em profundidade para escopo multi-tenant.
 *
 * Para tabelas com `organization_id`, o wrapper:
 *   - INSERT/UPSERT: injeta organization_id da org ativa (se ausente)
 *                     e bloqueia se o payload trouxer outra org.
 *   - UPDATE/DELETE: força filtro `.eq("organization_id", activeOrgId)`.
 *   - SELECT:        aplica `.eq("organization_id", activeOrgId)` automático.
 *
 * Tabelas fora da lista (profiles, organizations, organization_members)
 * passam direto e ficam sob RLS específica.
 *
 * Uso:
 *   import { db } from "@/integrations/supabase/withOrg";
 *   await db.from("companies").select("*");
 *   await db.from("companies").insert({ name: "Acme" });
 */
import { supabase } from "./client";
import type { Database } from "./types";

type SchemaTables = Database["public"]["Tables"];
type TableName = keyof SchemaTables;

/**
 * Superfície mínima de dispatch dinâmico do query builder do Supabase.
 *
 * O Proxy precisa invocar métodos sobrecarregados (`insert`/`upsert`/`update`/
 * `delete`/`select`) cujas assinaturas variam por tabela e não podem ser
 * reproduzidas através de um Proxy sem perder a inferência. Em vez de espalhar
 * `any`, modelamos apenas o contrato realmente usado pelo wrapper e a cadeia de
 * filtros encadeáveis retornada.
 */
interface OrgChain {
  eq: (column: string, value: unknown) => OrgChain;
  is: (column: string, value: unknown) => OrgChain;
  not: (column: string, operator: string, value: unknown) => OrgChain;
}
interface OrgDispatchBuilder {
  insert: (values: unknown, options?: unknown) => OrgChain;
  upsert: (values: unknown, options?: unknown) => OrgChain;
  update: (values: unknown, options?: unknown) => OrgChain;
  delete: (options?: unknown) => OrgChain;
  select: (...args: unknown[]) => OrgChain;
}

export const ACTIVE_ORG_STORAGE_KEY = "lux:active-org";
const STORAGE_KEY = ACTIVE_ORG_STORAGE_KEY;
let activeOrgIdMem: string | null = null;

/** Define a organização ativa em memória. */
export function setActiveOrgId(id: string | null) {
  activeOrgIdMem = id;
}

/**
 * Limpa a organização ativa em memória E no localStorage. Use no sign-out —
 * `setActiveOrgId(null)` sozinho não é suficiente porque `getActiveOrgId()`
 * cai de volta pro localStorage quando a memória está vazia (linha abaixo),
 * então uma sessão nova no mesmo navegador ainda herdaria a org do usuário
 * anterior até o efeito de `useActiveOrganization` se autocorrigir — nesse
 * intervalo, qualquer query que rode antes disso usa a org errada.
 */
export function clearActiveOrgId() {
  activeOrgIdMem = null;
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

/** Lê a organização ativa: memória → localStorage → null. */
export function getActiveOrgId(): string | null {
  if (activeOrgIdMem) return activeOrgIdMem;
  if (typeof window !== "undefined") {
    const ls = window.localStorage.getItem(STORAGE_KEY);
    if (ls) {
      activeOrgIdMem = ls;
      return ls;
    }
  }
  return null;
}

/**
 * Tabelas que possuem coluna `organization_id` e devem ser sempre
 * escopadas pela org ativa.
 */
export const ORG_SCOPED_TABLES = new Set<string>([
  // Etapa 209: a fila de raspagem e sua fila morta passaram a ser lidas pelo
  // wrapper. Antes estavam em ORG_UNSCOPED_TABLES ("leitura via supabase.from
  // + RLS"), o que deixava a barreira só na policy; agora o filtro por
  // organizacao ativa e acrescentado na consulta e a leitura sem organizacao
  // falha fechada.
  "scrape_dead_letter",
  "scrape_queue",
  "agent_chat_messages",
  "api_keys",
  "api_request_logs",
  "audit_log_stream_deliveries", // H10: historico de entregas do stream para SIEM; leitura admin via db + RLS
  "audit_log_streams",         // H10: destino do stream de auditoria; leitura/escrita admin via db + RLS (segredo so por RPC)
  "audit_logs",
  "automation_alerts",
  "campaign_events",
  "campaign_messages",
  "campaign_recipients",
  "campaign_replies",
  "campaigns",
  "companies",
  // H16: registro de consentimento por titular (LGPD art. 8). Append-only,
  // sempre escopado pela org ativa; a view `consentimento_atual` deriva o
  // estado corrente do ultimo evento.
  "consent_records",
  "data_subject_requests",
  "deal_activities",
  "deal_lost_reasons",
  "deal_stages",
  "deal_tasks",
  "deals",
  "email_accounts",
  "email_suppressions",
  "email_templates",
  "incidents",
  "intent_signals",
  "ip_allowlist",
  "ipc_config",
  "notifications",
  "next_best_actions",
  "oauth_sandbox_snapshots",
  "pii_redaction_rules",
  "push_subscriptions",
  "sales_goals",
  "satisfaction_responses",
  "satisfaction_surveys",
  "scheduled_reports",
  "scrape_jobs",
  "scrape_results",
  "stakeholders",
  // A4: times da organizacao (visibilidade por registro). Escopadas para que a
  // leitura sem organizacao ativa falhe fechada, como nas demais tabelas.
  "team_members",
  "teams",
  // Q1: canais de mensageria passam a ser expurgados e listados na Lixeira, o
  // que exige o filtro por organizacao ativa no wrapper (antes a tabela estava
  // em ORG_UNSCOPED_TABLES). Escrita continua so via RPC message_channel_save.
  "message_channels",
  "warmup_profiles",
  "webhook_deliveries",
  "webhooks",
  "workflow_run_events",
  "workflow_runs",
  "workflows",
]);

/**
 * Tabelas com política de soft delete (ADR-008). Nelas:
 *   - DELETE vira UPDATE `deleted_at = now()`.
 *   - SELECT filtra automaticamente `deleted_at IS NULL`.
 * A lixeira e restauração usam helpers dedicados (`db.trash`, `db.restore`,
 * `db.hardDelete`).
 * Lista única: o tipo `SoftDeleteTable` e o Set usado pelo wrapper saem daqui.
 * Antes eram duas listas mantidas à mão (4 aqui, 8 no tipo) e elas divergiram —
 * as quatro últimas apagavam em definitivo e as abas da lixeira ficavam vazias.
 */
const SOFT_DELETE_TABLE_LIST = [
  "companies",
  "deals",
  "campaigns",
  "workflows",
  "email_suppressions",
  "email_accounts",
  "api_keys",
  "webhooks",
  "email_templates",
  "scheduled_reports",
  "teams",
  "message_channels",
] as const;

const SOFT_DELETE_TABLES: ReadonlySet<string> = new Set(
  SOFT_DELETE_TABLE_LIST,
);

/**
 * Subconjunto de `SOFT_DELETE_TABLES` que tambem tem a coluna `active`.
 * `email_suppressions`, `companies`, `deals`, `campaigns` e `workflows` nao tem
 * a coluna, entao mandar `active: false` nelas estouraria a escrita.
 */
const SOFT_DELETE_WITH_ACTIVE_FLAG: ReadonlySet<string> = new Set([
  "email_accounts",
  "api_keys",
  "webhooks",
]);

/** Tabelas globais ou que gerenciam o próprio escopo via RLS específica. */
export const EXEMPT_TABLES = new Set<string>([
  "profiles",
  "organizations",
  "organizations_deleted_audit", // arquivo da RPC excluir_workspace: org_id e o da org removida (ja inexistente); RLS libera so para super_admin
  "organization_members",
  "organization_invites",
  "changelog_entries",      // changelog global: leitura para todo autenticado (RLS)
  "scheduled_report_runs",  // sem organization_id no banco: escopo próprio por user_id (RLS)
]);

/**
 * Tabelas que POSSUEM `organization_id` mas são acessadas intencionalmente
 * fora do wrapper `db` (via `supabase.from()` cru, RPC `SECURITY DEFINER`
 * ou apenas por edge functions / admin). Ficam sob RLS específica e NÃO
 * passam pela injeção automática de org.
 *
 * Cada entrada aqui é uma decisão consciente. O teste de sincronia
 * (`withOrg.registry.test.ts`) garante que TODA tabela com `organization_id`
 * esteja classificada em exatamente um destes conjuntos — impedindo gaps
 * silenciosos quando novas tabelas multi-tenant são criadas.
 */
export const ORG_UNSCOPED_TABLES = new Set<string>([
  // Vinculo tarefa<->evento de calendario (G8): gravado/lido pelo `calendar-sync`
  // com service_role; o front so consulta por deal/tarefa via RPC.
  "deal_task_calendar_links",
  // Espelho de `audit_logs` para o polling da API publica (G5): escrito pelo
  // trigger de auditoria e lido pela RPC `public_api_eventos_zapier`.
  "public_api_event_stream",
  "api_latency_alert_history",  // leitura via supabase.from + RLS (useApiLatencyAlertSettings)
  "api_latency_alert_settings", // leitura/escrita via supabase.from + RLS (useApiLatencyAlertSettings)
  "api_latency_snapshots",      // acesso via RPC api_latency_trend/stats (SECURITY DEFINER)
  "api_org_rate_limits",        // quota da API publica por organizacao: contada por edge function/RPC (SECURITY DEFINER), nunca pelo wrapper do front
  "automation_execution_logs", // leitura via supabase.from + RLS (useAutomationLogs)
  "automation_steps",          // leitura via supabase.from + RLS (JobDetailsSheet)
  "client_error_reports",      // etapa 291: coletor de erro do navegador — escrita SO pela edge error-report (service_role); o front nunca le de volta
  "company_reviews",           // Rodada #27: leitura via supabase.from + RLS (useCompanyReviews)
  "company_score_history",     // lida por ICPConfigView via db.from e gravada pelo workflow-engine
  "company_lifecycle_history", // item 29: historico de estagio, gravado so pelo trigger da migration 20261206180000
  "campaign_meetings", // item 35: uma linha por empresa x campanha; gravado so pela RPC registrar_reuniao_campanha
  "dashboard_layouts",         // layout de widgets por usuario: leitura/escrita via supabase.from + RLS (useDashboardLayout)
  "deal_predictions",          // previsao de fechamento: leitura via supabase.from + RLS (useDealPredictions); escrita via RPC SECURITY DEFINER
  "dlq_alert_history",         // leitura via supabase.from + RLS (useDlqAlertSettings)
  "dlq_alert_settings",        // leitura via supabase.from + RLS (useDlqAlertSettings)
  "dlq_health_snapshots",      // acesso via RPC dlq_health_trend (SECURITY DEFINER)
  "email_sync_log",            // leitura via supabase.from + RLS (useEmailSyncLog)
  "feature_flags",             // leitura via supabase.from + RLS (useFeatureFlags)
  "job_exports",               // gerado/consumido por edge functions
  "lusha_contacts",            // Rodada #27: escrita via edges Oracle (INSERT com onConflict); leitura direta via LushaIntelligenceView com RLS explícita
  "org_credit_budgets",        // etapa 151: teto de gasto por organizacao, lido/escrito so por RPC SECURITY DEFINER (org_credit_budget_status/set_org_credit_budget) e pelas edges pagas
  "lusha_credit_usage_log",    // Rodada #27: append-only por edge functions Lusha (service_role)
  "lusha_dm_search_history",   // Rodada #27: gravado por edges Oracle; leitura direta via useLusha* hooks com RLS
  "lusha_search_sessions",     // Rodada #27: escrita via oracle-search-decisors com trace/session id; leitura via LushaIntelligenceView
  "lead_scores",               // score de lead: leitura via supabase.from + RLS (useLeadScores); escrita via RPC SECURITY DEFINER
  "enrichment_provider_pricing", // preco por provider: read/upsert via supabase.from + RLS (enrichmentCost), org_id explicito
  "enrichment_provider_runs",    // consumo por chamada: escrita so pelo admin da edge oracle-enrich-contact; leitura por RPC
  "lead_score_models",         // versoes do modelo: leitura e treino so por RPC SECURITY DEFINER (lead_score_modelo_ativo, treinar_lead_score_modelo)
  "message_logs",              // G9: log de envio multicanal; escrita pela edge message-send (RLS sdr+)
  "oracle_rate_limits",        // Rodada #27: gerido por edges Oracle; leitura admin via supabase.from + RLS
  "org_proxies",               // Rodada #27: leitura via useOrgProxies + RLS admin-only
  "org_retry_policies",        // Rodada #27: leitura/escrita via useResilienceComparison com RLS admin-only
  "org_scrape_rate_limits",    // Rodada #27: leitura via useOrgRateLimit + RLS admin-only
  "org_violation_alert_settings", // painel de segurança via supabase.from + RLS
  "org_violation_alerts",      // painel de segurança via supabase.from + RLS
  "campaign_warmup_state",     // contador de aquecimento: leitura via supabase.from + RLS; escrita SO por RPC get/consume_warmup_slot (SECURITY DEFINER)
  "bi_embed_tokens",           // tokens de BI embutido (gap F8): admin da organizacao cria e revoga
  "bulk_imports",              // historico de importacao CSV: leitura/escrita via supabase.from + RLS (ImportCompaniesDialog)
  "oauth_state_nonces",        // Etapa 164: nonce do fluxo OAuth de e-mail — so as edges email-oauth-connect/callback (service_role) leem e escrevem; o front nunca toca
  "instagram_scrape_dead_letter", // DLQ do motor Instagram: leitura via supabase.from + RPC de replay
  "instagram_scrape_queue",    // fila do motor Instagram: escrita por edge instagram-enqueue, leitura por edge/worker
  "instagram_scrape_results",  // resultado do motor Instagram: gravado pelas edges instagram-worker
  "org_integrations",          // integracoes por org (HubSpot): leitura/escrita via supabase.from + RLS; edge hubspot-sync
  "places_api_usage",          // consumo da Places API por org: leitura via supabase.from + RLS (usePlacesApiUsage)
  "retry_policy_advisories",   // recomendacoes do ajustador de retry: leitura via supabase.from + RLS; escrito por edge retry-policy-tuner
  "role_permissions",          // matriz de permissoes por org: leitura/escrita via supabase.from com organization_id explicito + RLS (useRolePermissions)
  "web_scrape_dead_letter",    // DLQ do motor de scraping nativo: leitura via supabase.from + RPC de replay
  "web_scrape_queue",          // fila do motor de scraping nativo: leitura via supabase.from + RLS (useWebScrape)
  "web_scrape_results",        // resultado do scraping nativo: gravado pelas edges web-scrape-*
]);


export class OrgMismatchError extends Error {
  constructor(
    public table: string,
    public op: string,
    public expected: string | null,
    public got: unknown,
  ) {
    super(
      `[withOrg] Cross-org ${op} bloqueado em "${table}". Org ativa=${expected ?? "<none>"} payload=${String(got)}`,
    );
    this.name = "OrgMismatchError";
  }
}

/**
 * Lançado quando uma operação em tabela org-escopada (leitura ou escrita) é
 * tentada SEM uma organização ativa definida. Falhar fechado evita que um bug
 * de bootstrap (org ainda carregando) resulte em leitura, escrita ou deleção
 * fora do escopo da organização.
 */
export class MissingOrgContextError extends Error {
  constructor(public table: string, public op: string) {
    super(`[withOrg] Operação "${op}" em "${table}" bloqueada: nenhuma organização ativa.`);
    this.name = "MissingOrgContextError";
  }
}

/**
 * Lança o erro disparando também o handler global (toast + ações de
 * recuperação). O handler é registrado dinamicamente para evitar
 * dependência circular (`orgErrorHandler` importa esses tipos).
 */
type OrgErrorListener = (err: Error) => void;
let orgErrorListener: OrgErrorListener | null = null;
export function setOrgErrorListener(fn: OrgErrorListener | null) {
  orgErrorListener = fn;
}
function raise(err: Error): never {
  try { orgErrorListener?.(err); } catch { /* listener nunca pode quebrar a operação */ }
  throw err;
}

function assertOrgMatch(values: unknown, orgId: string, table: string, op: string) {
  const check = (row: unknown) => {
    if (row && typeof row === "object" && "organization_id" in row) {
      const got = (row as Record<string, unknown>).organization_id;
      if (got && got !== orgId) {
        raise(new OrgMismatchError(table, op, orgId, got));
      }
    }
  };
  if (Array.isArray(values)) values.forEach(check);
  else check(values);
}

/** Verifica se um registro pertence à org ativa (helper de UI). */
export function ensureSameOrg(
  record: { organization_id?: string | null } | null | undefined,
): boolean {
  const orgId = getActiveOrgId();
  if (!orgId || !record?.organization_id) return false;
  return record.organization_id === orgId;
}

function withOrg<T extends Record<string, unknown>>(row: T, orgId: string): T {
  if (row.organization_id) return row;
  return { ...row, organization_id: orgId };
}

function injectOrg<T>(values: T, orgId: string): T {
  if (Array.isArray(values)) {
    return values.map((v) =>
      v && typeof v === "object" ? withOrg(v as Record<string, unknown>, orgId) : v,
    ) as unknown as T;
  }
  if (values && typeof values === "object") {
    return withOrg(values as Record<string, unknown>, orgId) as unknown as T;
  }
  return values;
}

/**
 * Em UPDATE: remove `organization_id` do payload mesmo que igual à org
 * ativa — registros não devem mudar de org via update normal. Caso o
 * payload traga uma org diferente da ativa, `assertOrgMatch` já lançou.
 */
function stripOrgFromUpdate<T>(values: T): T {
  const strip = (row: Record<string, unknown>) => {
    if ("organization_id" in row) {
      const { organization_id: _omit, ...rest } = row;
      return rest;
    }
    return row;
  };
  if (Array.isArray(values)) {
    return values.map((v) =>
      v && typeof v === "object" ? strip(v as Record<string, unknown>) : v,
    ) as unknown as T;
  }
  if (values && typeof values === "object") {
    return strip(values as Record<string, unknown>) as unknown as T;
  }
  return values;
}

export function fromOrg<T extends TableName>(table: T) {
  const builder = supabase.from(table);
  const tableName = String(table);
  const isScoped = ORG_SCOPED_TABLES.has(tableName);
  const isExempt = EXEMPT_TABLES.has(tableName);

  // Deny-by-Default: Se a tabela não for escopada nem isenta, bloqueia o acesso.
  if (!isScoped && !isExempt) {
    throw new Error(`[withOrg] Acesso bloqueado: tabela "${tableName}" não possui classificação de escopo definida.`);
  }

  return new Proxy(builder, {
    get(target, prop, receiver) {
      const orgId = getActiveOrgId();
      // Dispatch dinâmico tipado: evita `any` sem reproduzir as sobrecargas.
      const dispatch = target as unknown as OrgDispatchBuilder;

      if (prop === "insert" || prop === "upsert") {
        return (values: unknown, options?: unknown) => {
          if (isScoped) {
            if (!orgId) raise(new MissingOrgContextError(tableName, String(prop)));
            assertOrgMatch(values, orgId, tableName, String(prop));
          }
          const next = orgId && isScoped ? injectOrg(values, orgId) : values;
          const method = dispatch[prop];
          return options === undefined ? method(next) : method(next, options);
        };
      }

      if (prop === "update" && isScoped) {
        return (values: unknown, options?: unknown) => {
          if (!orgId) raise(new MissingOrgContextError(tableName, "update"));
          assertOrgMatch(values, orgId, tableName, "update");
          const sanitized = stripOrgFromUpdate(values);
          const q = options === undefined ? dispatch.update(sanitized) : dispatch.update(sanitized, options);

          if (values && typeof values === "object" && "version" in values) {
            const version = (values as { version?: unknown }).version;
            if (typeof version === "number") {
              return q.eq("organization_id", orgId).eq("version", version);
            }
          }

          return q.eq("organization_id", orgId);
        };
      }

      if (prop === "delete" && isScoped) {
        return (options?: unknown) => {
          if (!orgId) raise(new MissingOrgContextError(tableName, "delete"));
          // Soft delete: converte DELETE em UPDATE deleted_at = now().
          // Nas duas tabelas com coluna `active` tambem desliga a flag, para que
          // qualquer leitor que so conheca `active` (cron, dispatcher, paineis)
          // pare de tratar o registro como vivo.
          if (SOFT_DELETE_TABLES.has(tableName)) {
            const patch: Record<string, unknown> = { deleted_at: new Date().toISOString() };
            if (SOFT_DELETE_WITH_ACTIVE_FLAG.has(tableName)) patch.active = false;
            return dispatch
              .update(patch)
              .eq("organization_id", orgId)
              .is("deleted_at", null);
          }
          return dispatch.delete(options).eq("organization_id", orgId);
        };
      }

      if (prop === "select" && isScoped) {
        return (...args: unknown[]) => {
          // Falha fechada: sem organização ativa a leitura não sai. O erro é
          // capturado pelo React Query/handler global (`src/lib/orgErrorHandler.ts`),
          // então a consulta nunca chega ao banco sem `.eq("organization_id", ...)`.
          if (!orgId) raise(new MissingOrgContextError(tableName, "select"));
          const q = dispatch.select(...args).eq("organization_id", orgId);
          // Soft delete: por padrão, esconde registros na lixeira.
          if (SOFT_DELETE_TABLES.has(tableName)) {
            return q.is("deleted_at", null);
          }
          return q;
        };
      }

      return Reflect.get(target, prop, receiver);
    },
  }) as typeof builder;
}

/** Nomes de tabelas com soft delete (para a UI de lixeira). */
export type SoftDeleteTable = (typeof SOFT_DELETE_TABLE_LIST)[number];

/**
 * Coluna usada como rotulo de cada tabela na lixeira. As tabelas que nao
 * tem coluna `name` usam `email` (email_accounts/email_suppressions) ou
 * `title` (deals); `RecycleBinView` monta o `select` a partir daqui, entao
 * um nome errado faz a aba inteira falhar — ha teste de sincronia contra
 * `types.ts` em `__tests__/trashLabelColumns.test.ts`.
 */
export const TRASH_LABEL_COLUMN: Record<SoftDeleteTable, string> = {
  companies: "name",
  deals: "title",
  campaigns: "name",
  workflows: "name",
  email_suppressions: "email",
  email_accounts: "email",
  api_keys: "name",
  webhooks: "name",
  email_templates: "name",
  scheduled_reports: "name",
  teams: "name",
  message_channels: "name",
};

/** Uma linha da lixeira, como as funções de administrador do banco devolvem. */
export interface TrashRow {
  id: string;
  rotulo: string;
  deleted_at: string;
}

/**
 * LIXEIRA (etapa 130, achado G20-4): desde
 * `supabase/migrations/20261202061000..061800`, as políticas de leitura das
 * nove tabelas com `deleted_at` exigem `deleted_at IS NULL` — o registro
 * excluído não sai mais do banco por consulta comum, nem quando a consulta
 * não passa por este wrapper.
 *
 * Consequência medida em Postgres 16 com as migrations aplicadas: com a
 * política filtrada, `UPDATE ... WHERE id = $1` sobre um registro na lixeira
 * afeta ZERO linhas (o Postgres aplica as políticas de SELECT quando o comando
 * tem WHERE sobre colunas da tabela). Por isso lixeira, restauração e exclusão
 * definitiva passaram a usar funções `SECURITY DEFINER` restritas a
 * administrador da organização (`20261202060900_lixeira_acesso_admin.sql`), em
 * vez de ler e escrever a tabela direto.
 */
async function trashList(table: SoftDeleteTable, limite = 200) {
  const orgId = getActiveOrgId();
  if (!orgId) raise(new MissingOrgContextError(table, "trash.list"));
  const { data, error } = await supabase.rpc("lixeira_listar", {
    _org_id: orgId,
    _tabela: table,
    _coluna_rotulo: TRASH_LABEL_COLUMN[table],
    _limite: limite,
  });
  return { data: (data ?? []) as TrashRow[], error };
}

/** Restaura um registro da lixeira (deleted_at = null), escopado por org. */
async function restoreRow(table: SoftDeleteTable, id: string) {
  const orgId = getActiveOrgId();
  if (!orgId) raise(new MissingOrgContextError(table, "restore"));
  const { error } = await supabase.rpc("lixeira_restaurar", {
    _org_id: orgId,
    _tabela: table,
    _id: id,
  });
  return { error };
}

/** Exclusão permanente (hard delete) de um item já na lixeira, escopado por org. */
async function hardDeleteRow(table: SoftDeleteTable, id: string) {
  const orgId = getActiveOrgId();
  if (!orgId) raise(new MissingOrgContextError(table, "hardDelete"));
  const { error } = await supabase.rpc("lixeira_excluir_definitivo", {
    _org_id: orgId,
    _tabela: table,
    _id: id,
  });
  return { error };
}

/** API conveniente: `db.from("companies").select("*")`. */
export const db = {
  from: fromOrg,
  trash: trashList,
  restore: restoreRow,
  hardDelete: hardDeleteRow,
};
