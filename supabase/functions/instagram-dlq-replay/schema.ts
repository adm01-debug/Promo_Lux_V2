/**
 * Contrato de entrada do `instagram-dlq-replay`.
 *
 * O schema já era este (`BodySchema`, antes em `index.ts:11-16`); o que muda é
 * de onde vem a resposta de falha. O `BodySchema.parse(...)` em `index.ts:49`
 * jogava para o `catch` de `:50-52`, que devolvia 400
 * `{"error":"invalid_body","details":"<mensagem do ZodError>"}` — uma string de
 * ZodError, cujo formato muda com a versão da biblioteca, no lugar da lista de
 * campos. Pior: esse corpo nunca chegava ao cliente, porque o helper `json()`
 * usa `corsPara(req)` com `req` fora de escopo (`index.ts:109`) e lança
 * `ReferenceError` em toda chamada, virando 500 genérico.
 *
 * Campos, tipos e faixas são os mesmos de antes; nada passa a ser recusado que
 * já não fosse. Só a resposta muda: 422 com `fields`, pela camada, que monta a
 * resposta com os cabeçalhos do `req` do handler e por isso sai de pé.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoReplayDlq = z.object({
  organization_id: z.string().uuid(),
  dlq_ids: z.array(z.string().uuid()).max(500).optional(),
  limit: z.number().int().min(1).max(500).optional(),
  reason: z.string().min(1).max(200).optional(),
});

export type CorpoReplayDlq = z.infer<typeof CorpoReplayDlq>;
