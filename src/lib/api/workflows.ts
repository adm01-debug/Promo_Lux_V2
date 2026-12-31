import { supabase } from "@/integrations/supabase/client";
import { getActiveOrgId } from "@/integrations/supabase/withOrg";
import type { EventoDeWorkflow, GatilhoDeWorkflow } from "@/lib/workflows/eventos";

const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/workflow-engine`;

export type WorkflowPhase = "scrape" | "enrich" | "ipc_score";

export interface WorkflowStep {
  id: string;
  // E041 / A-066: os tipos do motor são scrape/enrich/filter; email, wait,
  // condition, notify, webhook e tag são passos de ação que rodam depois da coleta.
  type: "scrape" | "enrich" | "filter" | "email" | "wait" | "condition" | "notify" | "webhook" | "tag";
  label: string;
  provider?: string;
  /** Fase do engine que este step liga. Ausente em workflows legados = todas rodam. */
  phase?: WorkflowPhase;
}

export interface WorkflowRunResults {
  scrape?: { status?: string; [key: string]: unknown };
  enrich?: { companies_imported?: number; [key: string]: unknown };
  ipc_score?: { companies_scored?: number; [key: string]: unknown };
  summary?: { total_companies?: number; qualified?: number; success_rate?: number; [key: string]: unknown };
  [key: string]: unknown;
}

export interface WorkflowRun {
  id: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  /** E5: quando preenchido, o run esta esperando a hora de retomar. */
  waiting_until?: string | null;
  results: WorkflowRunResults;
}

export interface Workflow {
  id: string;
  /** Dono: o motor envia pela conta de e-mail desta pessoa. */
  user_id?: string;
  name: string;
  description: string | null;
  status: string;
  steps: WorkflowStep[];
  config: Record<string, unknown>;
  leads_processed: number;
  leads_qualified: number;
  success_rate: number;
  last_run_at: string | null;
  created_at: string;
  updated_at: string;
  workflow_runs?: WorkflowRun[];
}

/**
 * Periodo entre execucoes automaticas do workflow (cron `run-scheduled`).
 * A regra mora em `@/lib/workflows/agenda`.
 */
async function callWorkflowApi(action: string, options: RequestInit = {}, params: Record<string, string> = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error("Not authenticated");

  const searchParams = new URLSearchParams({ action, ...params });
  const res = await fetch(`${FUNCTIONS_URL}?${searchParams}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${session.access_token}`,
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const workflowApi = {
  async list(): Promise<Workflow[]> {
    return callWorkflowApi("list");
  },

  async create(data: { name: string; description: string; steps: WorkflowStep[]; config: Record<string, unknown>; organization_id?: string }): Promise<Workflow> {
    // O engine roda com service_role e não tem auth.uid(): sem organization_id
    // explícito o INSERT viola o NOT NULL. Manda a org ativa do tenant.
    const organization_id = data.organization_id ?? getActiveOrgId() ?? undefined;
    return callWorkflowApi("create", { method: "POST", body: JSON.stringify({ ...data, organization_id }) });
  },

  async run(workflowId: string, options: { recalculate?: boolean } = {}): Promise<{ run_id: string; results: WorkflowRunResults }> {
    return callWorkflowApi("run", {
      method: "POST",
      body: JSON.stringify({ workflow_id: workflowId, recalculate: options.recalculate === true }),
    });
  },

  /**
   * Etapa 098: recalcula a nota das empresas ja pontuadas da organizacao.
   * Operacao em massa — a tela confirma antes de chamar.
   */
  async recalculateScores(organizationId?: string): Promise<{
    reprocessed: number;
    changed: number;
    unchanged: number;
    sample: { id: string; from: number | null; to: number }[];
  }> {
    const org = organizationId ?? getActiveOrgId() ?? undefined;
    if (!org) throw new Error("Nenhuma organizacao ativa");
    return callWorkflowApi("recalculate-scores", {
      method: "POST",
      body: JSON.stringify({ organization_id: org }),
    });
  },

  async toggleStatus(workflowId: string, newStatus: string): Promise<void> {
    await callWorkflowApi("toggle-status", {
      method: "POST",
      body: JSON.stringify({ workflow_id: workflowId, new_status: newStatus }),
    });
  },

  /** `schedule_minutes`: 0 = manual; null = volta ao padrao do motor. */
  async updateSchedule(workflowId: string, scheduleMinutes: number | null): Promise<void> {
    await callWorkflowApi("update-schedule", {
      method: "POST",
      body: JSON.stringify({ workflow_id: workflowId, schedule_minutes: scheduleMinutes }),
    });
  },

  /**
   * Gatilhos por evento do workflow (item E3). Array vazio remove todos e
   * devolve o workflow ao disparo só por agenda/clique.
   */
  async updateTriggers(workflowId: string, triggers: GatilhoDeWorkflow[]): Promise<void> {
    await callWorkflowApi("update-triggers", {
      method: "POST",
      body: JSON.stringify({ workflow_id: workflowId, triggers }),
    });
  },

  /**
   * Avisa o motor que um evento aconteceu. Os workflows da organização com
   * gatilho correspondente passam a rodar. Deve ser "fire and forget": a ação
   * que gerou o evento não pode falhar porque o disparo falhou.
   */
  async emitirEvento(
    event: EventoDeWorkflow,
    contexto: Record<string, string | number | boolean | null> = {},
    organizationId?: string,
  ): Promise<{ event: string; workflows: number; executados: { workflow_id: string; run_id?: string; erro?: string }[] }> {
    return callWorkflowApi("emitir-evento", {
      method: "POST",
      body: JSON.stringify({ event, contexto, organization_id: organizationId ?? getActiveOrgId() ?? undefined }),
    });
  },

  async delete(workflowId: string): Promise<void> {
    await callWorkflowApi("delete", { method: "DELETE" }, { id: workflowId });
  },
};
