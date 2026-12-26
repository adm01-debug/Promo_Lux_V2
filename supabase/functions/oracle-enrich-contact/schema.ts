/**
 * Contrato de entrada do `oracle-enrich-contact`.
 *
 * As regras do campo são as mesmas de antes (`InputSchema`, antigo
 * `index.ts:56-58`): o schema foi movido para cá sem alterar limite nenhum.
 * O que muda é a RESPOSTA da falha: era 400
 * `{ "error": "bad_input", "detail": "<mensagem crua do ZodError>" }`
 * (`index.ts:343-346`) — um JSON multilinha com o formato interno do zod, que
 * muda entre versões da biblioteca e não diz ao front qual campo reprovou.
 * Agora é o 422 único, com a lista de campos.
 *
 * Mudança de comportamento declarada: corpo que não é JSON vira 400
 * `json_invalido` em vez de 400 `bad_input`. Antes os dois casos caíam no
 * mesmo `catch` e quem integra não distinguia "mandei JSON quebrado" de
 * "mandei campo errado".
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoEnriquecerContato = z.object({
  contact_ids: z.array(z.string().uuid()).min(1).max(50),
});

export type CorpoEnriquecerContato = z.infer<typeof CorpoEnriquecerContato>;
