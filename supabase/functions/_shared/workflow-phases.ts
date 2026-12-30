/**
 * Fases executaveis de um workflow.
 *
 * O campo `workflows.steps` (jsonb) declara quais fases do pipeline rodam.
 * Cada step pode trazer `{ phase: "scrape" | "enrich" | "ipc_score" }`.
 * Workflows legados tem `steps` vazio ou sem `phase` — nesse caso todas as
 * fases rodam, exatamente como antes deste campo passar a ser interpretado.
 * A excecao e o fluxo feito so de acoes (e-mail, espera, condicao, notificacao,
 * webhook, tag): o editor nao grava `phase` nesses passos, entao nao roda fase.
 */
import { TIPOS_DE_PASSO_DE_ACAO } from "./workflow-steps.ts";

export const WORKFLOW_PHASES = ["scrape", "enrich", "ipc_score"] as const;
export type WorkflowPhase = (typeof WORKFLOW_PHASES)[number];

export function declaredPhases(steps: unknown): string[] {
  if (!Array.isArray(steps)) return [];
  return steps
    .map((s: unknown) => (s as Record<string, unknown> | null)?.phase)
    .filter((p: unknown): p is string => typeof p === "string");
}

/** `filter` fica de fora: sem `phase` ele e do formato antigo (source/enrich/filter). */
const TIPOS_SEM_FASE = new Set<unknown>(
  TIPOS_DE_PASSO_DE_ACAO.filter((tipo) => tipo !== "filter"),
);

function somenteAcoes(steps: unknown): boolean {
  if (!Array.isArray(steps) || steps.length === 0) return false;
  return steps.every((s: unknown) =>
    TIPOS_SEM_FASE.has((s as Record<string, unknown> | null)?.type),
  );
}

export function phaseEnabled(steps: unknown, phase: WorkflowPhase): boolean {
  const declared = declaredPhases(steps);
  if (declared.length === 0) return !somenteAcoes(steps);
  return declared.includes(phase);
}
