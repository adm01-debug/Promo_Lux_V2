/**
 * Contrato de entrada do `instagram-enqueue`.
 *
 * O schema já era este (`BodySchema` + `ParamsSchema`, antes em
 * `index.ts:40-54`), inclusive o `params` com `.default({})` e o descarte de
 * chave desconhecida dentro dele. O que muda é a resposta de falha: o
 * `BodySchema.parse(...)` de `index.ts:79` caía no `catch` de `:80-82` e
 * devolvia 400 `{"error":"invalid_body","details":"<mensagem do ZodError>"}` —
 * texto de ZodError, que muda com a versão da biblioteca e não diz em código
 * qual campo reprovou.
 *
 * Faixas iguais às que o código antigo aplicava por clamp, para não recusar
 * chamada legítima do front (`src/components/lux/monitoring/InstagramEnqueuePanel.tsx:62`,
 * que envia apenas target_type, target_value, params.limit e organization_id).
 * Nada passa a ser recusado que já não fosse; só o formato da recusa muda.
 */

import { z } from "https://esm.sh/zod@3.23.8";

const ParametrosEnfileirar = z
  .object({
    limit: z.number().int().min(1).max(1000).optional(),
    max_attempts: z.number().int().min(1).max(10).optional(),
    sla_seconds: z.number().int().min(10).max(3600).optional(),
    correlation_id: z.string().min(1).max(200).optional(),
  })
  .default({});

export const CorpoEnfileirarInstagram = z.object({
  target_type: z.enum(["profile", "posts", "hashtag", "comments"]),
  target_value: z.string().trim().min(1).max(500),
  organization_id: z.string().uuid().optional(),
  params: ParametrosEnfileirar,
});

export type CorpoEnfileirarInstagram = z.infer<typeof CorpoEnfileirarInstagram>;
