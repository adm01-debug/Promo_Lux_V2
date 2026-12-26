/**
 * Contrato de entrada do `calendar-sync`.
 *
 * Antes não havia validação nenhuma: `action` com qualquer valor desconhecido
 * virava `"both"` em silêncio (`lerAcao`), `limit` não numérico virava `NaN` e
 * seguia para o `.limit()` do PostgREST, e `task_id`/`organization_id` com tipo
 * ou formato errado iam direto para o `.eq()` e voltavam como 500 com a
 * mensagem crua do Postgres.
 *
 * O schema preserva o que o código já fazia de propósito — padrão `"both"` para
 * `action`, padrão 50 e **clamp 1..200** para `limit` — e passa a recusar o que
 * antes era aceito e vazava: valor fora do enum, tipo errado e texto vazio.
 *
 * Mudança de comportamento declarada: `action` fora de push/pull/both agora é
 * 422 em vez de virar `"both"`; `limit` não numérico e `task_id`/
 * `organization_id` com tipo errado ou em branco agora são 422 em vez de 500 do
 * Postgres. Os chamadores reais — `src/components/lux/deals/DealTasksPanel.tsx`
 * (`{ action: "both", task_id }`) e o cron de sincronização — continuam valendo.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const ACOES = ["push", "pull", "both"] as const;

export const LIMITE_PADRAO = 50;
export const LIMITE_MIN = 1;
export const LIMITE_MAX = 200;

/** Id opcional: ausente segue valendo; em branco passa a reprovar. */
const idOpcional = z.string().trim().min(1).optional();

export const CorpoCalendarSync = z.object({
  // `null` e ausente continuam virando "both", como em `lerAcao`.
  action: z
    .enum(ACOES)
    .nullish()
    .transform((v) => v ?? "both"),
  task_id: idOpcional,
  organization_id: idOpcional,
  // Mesmo clamp de antes: valor fora da faixa é ajustado, não recusado.
  limit: z
    .number()
    .nullish()
    .transform((v) =>
      Math.min(Math.max(v ?? LIMITE_PADRAO, LIMITE_MIN), LIMITE_MAX),
    ),
});

export type CorpoCalendarSync = z.infer<typeof CorpoCalendarSync>;
