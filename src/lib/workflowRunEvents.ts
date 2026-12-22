import type { EventoDoRun } from "@/hooks/useWorkflowRunEvents";

const texto = (valor: unknown): string | null => {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === "string") return valor;
  if (typeof valor === "number") return valor.toLocaleString("pt-BR");
  if (typeof valor === "boolean") return valor ? "sim" : "não";
  return null;
};

/**
 * Detalhes úteis do payload de um evento de execução, em PT-BR. O payload é
 * `jsonb` livre: só os campos que o motor grava de fato (ver
 * `complete_workflow_step`, `fail_workflow_step` e
 * `workflow-engine/execucao.ts`) viram linha na tela; o resto fica de fora para
 * não despejar JSON cru para quem não é dev.
 */
export const detalhesDoEvento = (
  evento: EventoDoRun,
): { rotulo: string; valor: string }[] => {
  const p = (evento.payload ?? {}) as Record<string, unknown>;
  const campos: { chave: string; rotulo: string }[] = [
    { chave: "error", rotulo: "Erro" },
    { chave: "step", rotulo: "Passo" },
    { chave: "attempt", rotulo: "Tentativa" },
    { chave: "companies_imported", rotulo: "Importados" },
    { chave: "companies_scored", rotulo: "Pontuados" },
    { chave: "qualified", rotulo: "Qualificados" },
    { chave: "passos_restantes", rotulo: "Passos restantes" },
    { chave: "passos_executados", rotulo: "Passos executados" },
    { chave: "retomar_em", rotulo: "Retoma em" },
  ];
  return campos
    .map(({ chave, rotulo }) => ({ rotulo, valor: texto(p[chave]) }))
    .filter(
      (item): item is { rotulo: string; valor: string } =>
        item.valor !== null && item.valor !== "",
    );
};
