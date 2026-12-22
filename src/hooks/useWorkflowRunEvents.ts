import { useQuery } from "@tanstack/react-query";
import { db } from "@/integrations/supabase/withOrg";

/** Vocabulário gravado pelo motor em `workflow_run_events` (append-only). */
export type TipoDeEventoDoRun =
  | "run_claimed"
  | "step_started"
  | "step_completed"
  | "step_failed"
  | "run_completed"
  | "run_failed"
  | "run_paused"
  | "run_resumed";

export interface EventoDoRun {
  id: string;
  event_type: TipoDeEventoDoRun | string;
  step_name: string | null;
  payload: Record<string, unknown> | null;
  created_at: string;
}

/** Teto de leitura: um run longo pode ter muitos eventos e a tela é um drawer. */
export const LIMITE_DE_EVENTOS = 200;

/**
 * Gap A-108 — o motor grava a trilha passo a passo em `workflow_run_events`
 * desde a migration `20261124030000_d18_durable_workflow_execution.sql`, mas
 * nenhuma tela lia a tabela. Esta consulta é só leitura (a tabela é append-only
 * e `authenticated` não tem INSERT/UPDATE/DELETE) e ordena do mais antigo para
 * o mais novo, que é a ordem em que a execução aconteceu.
 */
export const useWorkflowRunEvents = (
  runId: string | null | undefined,
  enabled = true,
) =>
  useQuery<EventoDoRun[]>({
    queryKey: ["workflow-run-events", runId],
    enabled: enabled && !!runId,
    staleTime: 10_000,
    queryFn: async () => {
      const { data, error } = await db
        .from("workflow_run_events")
        .select("id, event_type, step_name, payload, created_at")
        .eq("run_id", runId!)
        .order("created_at", { ascending: true })
        .limit(LIMITE_DE_EVENTOS);
      if (error) throw error;
      return (data ?? []) as unknown as EventoDoRun[];
    },
  });
