/**
 * Decisoes do `instagram-enqueue` que nao precisam de rede.
 *
 * Extraidas de `instagram-enqueue/index.ts` (etapa E162, A-126) sem mudar
 * comportamento: o calculo de SLA (`:70-83`), a deteccao do pedido repetido
 * (`:146-160`) e a formatacao da resposta (`:158` / `:165`).
 */

import type { InstagramTargetType } from '../_shared/instagram-config-hash.ts';

/**
 * SLA derivado do tipo de alvo e do volume: 60s de base mais o custo por item
 * fetchado. Piso de 30s e teto de 3600s. `params.sla_seconds`, quando vem,
 * vence o derivado — quem pediu sabe quanto pode esperar.
 */
export const CUSTO_POR_ITEM: Record<InstagramTargetType, number> = {
  profile: 2.0,
  posts: 1.5,
  hashtag: 1.2,
  comments: 0.8,
};

export const SLA_BASE_SEGUNDOS = 60;
export const SLA_MINIMO_SEGUNDOS = 30;
export const SLA_MAXIMO_SEGUNDOS = 3600;

export function slaDerivado(targetType: InstagramTargetType, limit: number): number {
  const bruto = SLA_BASE_SEGUNDOS + CUSTO_POR_ITEM[targetType] * limit;
  return Math.max(SLA_MINIMO_SEGUNDOS, Math.min(SLA_MAXIMO_SEGUNDOS, Math.round(bruto)));
}

export function slaDoPedido(
  targetType: InstagramTargetType,
  limit: number,
  slaPedidoSegundos?: number | null,
): number {
  return slaPedidoSegundos ?? slaDerivado(targetType, limit);
}

/** 23505 (unique_violation) significa que a tarefa ativa com o mesmo hash ja existe. */
export function ehPedidoRepetido(codigo: string | null | undefined): boolean {
  return (codigo ?? '').startsWith('23');
}

export interface RespostaEnfileiramento {
  status: 200;
  body: { queue_id: string; trace_id: string | null; deduplicated: boolean };
}

/**
 * O formato da resposta e contrato com o painel
 * (`InstagramEnqueuePanel.tsx`): `queue_id`, `trace_id` e `deduplicated`
 * sempre presentes, nos dois caminhos.
 */
export function respostaEnfileiramento(
  tarefa: { id: string; trace_id: string | null },
  deduplicated: boolean,
): RespostaEnfileiramento {
  return {
    status: 200,
    body: { queue_id: tarefa.id, trace_id: tarefa.trace_id, deduplicated },
  };
}