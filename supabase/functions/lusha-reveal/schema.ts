/**
 * Contrato de entrada do `lusha-reveal`.
 *
 * O esquema já existia (`CorpoSchema`/`MetadataSchema`, antigo
 * `index.ts:38-53`) e os limites continuam os mesmos — revelação consome
 * crédito pago da Lusha, então o corpo segue estrito antes da primeira
 * chamada. O que muda é a RESPOSTA da falha: era 400
 * `{ "error": "<mensagem da PRIMEIRA issue>", "campo": "<path[0]>" }`
 * (`index.ts:193-200`), que mostrava UM erro por vez e obrigava o chamador a
 * corrigir de um em um. Agora é o 422 único, com todos os campos que
 * reprovaram.
 *
 * Por isso as mensagens próprias do esquema saíram: no formato único o texto
 * exibível é um só (`Dados inválidos.`) e o detalhe vai em `fields`, campo a
 * campo. Mantê-las seria código morto.
 *
 * `bitrix_card_id` é o único campo conhecido de `metadata`. Chave desconhecida
 * continua PASSANDO (`.passthrough()`), para não quebrar chamador que mande
 * algo a mais.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const MAX_CONTATOS = 100;
export const MAX_BITRIX_CARD_ID = 100;

const MetadataSchema = z
  .object({
    bitrix_card_id: z.string().max(MAX_BITRIX_CARD_ID).nullish(),
  })
  .passthrough();

export const CorpoRevelacao = z.object({
  requestId: z.string().min(1),
  // E015: organizacao da tela; ausente usa a padrao do usuario.
  organization_id: z.string().trim().min(1).optional(),
  contactIds: z.array(z.string().min(1)).min(1).max(MAX_CONTATOS),
  revealEmails: z.boolean().default(true),
  revealPhones: z.boolean().default(true),
  metadata: MetadataSchema.optional(),
});

export type CorpoRevelacao = z.infer<typeof CorpoRevelacao>;
