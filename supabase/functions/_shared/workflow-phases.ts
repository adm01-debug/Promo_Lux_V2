/**
 * Fases executaveis de um workflow.
 *
 * O campo `workflows.steps` (jsonb) declara quais fases do pipeline rodam.
 * Cada step pode trazer `{ phase: "scrape" | "enrich" | "ipc_score" }`.
 * Workflows legados tem `steps` vazio ou sem `phase` — nesse caso todas as
 * fases rodam, exatamente como antes deste campo passar a ser interpretado.
 */
export const WORKFLOW_PHASES = ["scrape", "enrich", "ipc_score"] as const;
export type WorkflowPhase = (typeof WORKFLOW_PHASES)[number];

/**
 * Só fase do pipeline conta como declaração. Um fluxo montado só com ações
 * (`email`, `wait`, `condition`) declara zero fases, e antes disso o motor
 * tratava como legado e rodava coleta — gastando cota em busca que ninguém
 * pediu (A-066 / E041).
 */
export function declaredPhases(steps: unknown): string[] {
  if (!Array.isArray(steps)) return [];
  return steps
    .map((s: unknown) => (s as Record<string, unknown> | null)?.phase)
    .filter(
      (p: unknown): p is string =>
        typeof p === "string" && (WORKFLOW_PHASES as readonly string[]).includes(p),
    );
}

/** O fluxo declara alguma fase? Sem declaração é legado e roda o pipeline todo. */
export function declaraFases(steps: unknown): boolean {
  return declaredPhases(steps).length > 0;
}

export function phaseEnabled(steps: unknown, phase: WorkflowPhase): boolean {
  // Legado (sem steps) roda tudo. Fluxo com passos só roda as fases declaradas.
  if (!Array.isArray(steps) || steps.length === 0) return true;
  return declaredPhases(steps).includes(phase);
}
