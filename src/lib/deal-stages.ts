/**
 * Transições permitidas entre etapas do funil (etapa 106 / G29-2).
 *
 * Antes disso `DealsView.tsx:70-74` movia o negócio de qualquer etapa para
 * qualquer outra: um negócio ganho voltava para "contato inicial" e inflava a
 * contagem de conversão. As regras aqui são deliberadamente permissivas —
 * voltar uma etapa é legítimo e reordenar as colunas não é movimentação — e
 * proíbem só o que corrompe medida: sair de uma etapa fechada.
 *
 * O banco repete a mesma regra (migration da etapa 106) porque a API pública e
 * o motor de fluxos também movem negócios, sem passar por esta tela.
 */

export type StageType = "open" | "won" | "lost";

export interface StageLike {
  id: string;
  name: string;
  type: StageType | string;
}

const CLOSED: readonly string[] = ["won", "lost"];

export function isClosedStageType(type: string | null | undefined): boolean {
  return !!type && CLOSED.includes(type);
}

export interface TransitionCheck {
  allowed: boolean;
  reason?: string;
}

/**
 * Diz se mover o negócio de `fromId` para `toId` é permitido.
 *
 * Reabrir um negócio fechado é bloqueado de propósito: `closed_at` (etapa 100)
 * seria limpo e o histórico de conversão perderia o fechamento. Para reabrir,
 * o caminho é criar um novo negócio ou usar o fluxo dedicado quando existir.
 */
export function checkStageTransition(
  stages: readonly StageLike[],
  fromId: string | null | undefined,
  toId: string | null | undefined,
): TransitionCheck {
  if (!toId || fromId === toId) return { allowed: true };

  const from = stages.find((s) => s.id === fromId);
  const to = stages.find((s) => s.id === toId);
  if (!from || !to) return { allowed: true };

  if (isClosedStageType(from.type) && !isClosedStageType(to.type)) {
    const destaque = from.type === "won" ? "ganho" : "perdido";
    return {
      allowed: false,
      reason: `Este negócio já foi marcado como ${destaque}. Crie um novo negócio para reabrir a negociação.`,
    };
  }

  if (
    isClosedStageType(from.type) &&
    isClosedStageType(to.type) &&
    from.type !== to.type
  ) {
    return {
      allowed: false,
      reason: "Não é possível trocar diretamente entre ganho e perdido.",
    };
  }

  return { allowed: true };
}
