/**
 * Contrato de entrada do `conversation-intel`.
 *
 * Antes a validação era manual no handler: `deal_id` só era testado por
 * veracidade (`if (!deal_id)`), então um número passava e virava 404
 * "Deal nao encontrado"; `text` com tipo errado quebrava no `.trim()`; e a
 * regra "texto de 10 caracteres OU áudio" saía como 400 com texto livre.
 *
 * O schema mantém o padrão `"note"` de `text_type` e a regra condicional com a
 * MESMA mensagem de antes, e passa a recusar tipo errado e `deal_id` em branco.
 *
 * `text` continua sem tamanho mínimo próprio de propósito: a tela manda
 * `text: ""` quando anexa áudio (`DealDetailDrawer.tsx:98`), e isso é chamada
 * válida. Quem cobra o mínimo é a regra condicional abaixo.
 *
 * A validação do áudio em si (mime aceito, base64, teto de 15 MB) fica onde já
 * estava, em `_shared/conversation-intel-core.ts` (`validarAudio`), e continua
 * saindo como 400 com a mensagem própria dela — aqui só se confere o tipo.
 *
 * Mudança de comportamento declarada: `deal_id` ausente/vazio/com tipo errado e
 * "texto curto sem áudio" agora são 422 com o campo nomeado, em vez de 400 com
 * texto livre; corpo que não é JSON vira 400 `json_invalido` em vez de 400
 * `{"error":"JSON invalido"}`.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Mínimo de texto quando não vem áudio (mesmo número de antes). */
export const MIN_TEXT = 10;

export const CorpoConversationIntel = z
  .object({
    deal_id: z.string().trim().min(1),
    text: z.string().optional(),
    text_type: z.string().default("note"),
    audio_base64: z.string().optional(),
    audio_mime: z.string().optional(),
  })
  .superRefine((valor, ctx) => {
    const temAudio =
      typeof valor.audio_base64 === "string" &&
      valor.audio_base64.trim().length > 0;
    if (temAudio) return;
    if (!valor.text || valor.text.trim().length < MIN_TEXT) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["text"],
        message: `text muito curto (min ${MIN_TEXT} chars) ou envie audio_base64`,
      });
    }
  });

export type CorpoConversationIntel = z.infer<typeof CorpoConversationIntel>;
