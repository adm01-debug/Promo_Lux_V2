/**
 * Contrato de entrada do `web-dlq-replay`.
 *
 * O schema é o mesmo `BodySchema` que estava em `index.ts:11-16`: mesmos
 * campos, mesmos limites. O que muda é QUEM responde o erro — antes
 * `BodySchema.parse` lançava e o `catch` devolvia
 * `400 { error: "invalid_body", details: <mensagem do ZodError> }`
 * (`index.ts:51`) pelo helper `json()`, que referencia `req` fora de escopo
 * (`index.ts:108`) e por isso virava um 500 genérico do runtime: o cliente
 * nunca via qual campo reprovou. Agora a recusa sai no formato único 422, com
 * a lista de campos.
 *
 * Os padrões (`dlq_ids ?? null`, `limit ?? 50`, `reason ?? 'manual_replay'`)
 * continuam onde estavam, no ponto da chamada do RPC (`index.ts:85-88`); por
 * isso os campos seguem `.optional()` e não ganham `.default()` aqui.
 *
 * Mudança de comportamento declarada: nenhuma regra de campo mudou — o que
 * muda é a resposta, que passa a chegar ao cliente (422 com `fields`) em vez
 * de virar 500.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const MAX_DLQ_IDS = 500;
export const MAX_LIMIT = 500;
export const MAX_REASON = 200;

export const CorpoDlqReplay = z.object({
  organization_id: z.string().uuid(),
  dlq_ids: z.array(z.string().uuid()).max(MAX_DLQ_IDS).optional(),
  limit: z.number().int().min(1).max(MAX_LIMIT).optional(),
  reason: z.string().min(1).max(MAX_REASON).optional(),
});

export type CorpoDlqReplay = z.infer<typeof CorpoDlqReplay>;
