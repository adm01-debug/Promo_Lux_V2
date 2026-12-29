import type { DealStage } from "@/hooks/useDeals";

/**
 * E103: move a etapa `id` uma casa para cima ou para baixo e regrava a
 * `position` só das duas afetadas — é o que o kanban lê para ordenar.
 */
export function trocaDePosicao(
  etapas: DealStage[],
  id: string,
  dir: -1 | 1,
): { id: string; position: number }[] {
  const ordenadas = [...etapas].sort((a, b) => a.position - b.position);
  const indice = ordenadas.findIndex((e) => e.id === id);
  const alvo = indice + dir;
  if (indice < 0 || alvo < 0 || alvo >= ordenadas.length) return [];
  const arrastada = ordenadas[indice];
  const vizinha = ordenadas[alvo];
  return [
    { id: arrastada.id, position: vizinha.position },
    { id: vizinha.id, position: arrastada.position },
  ];
}
