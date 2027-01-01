/**
 * Contrato de entrada do `email-writer-bulk`.
 *
 * O schema zod já existia dentro de `index.ts` (`BodySchema`); aqui ele só muda
 * de arquivo, campo a campo igual, para o endpoint passar a responder a falha
 * de validação no formato único de 422 em vez do
 * `400 { error: "Entrada invalida", details: <flatten do zod> }`.
 *
 * Nada no que é aceito muda: os tetos continuam vindo de `LIMITE_POR_LOTE` e os
 * tons de `TONS_VALIDOS`, ambos de `_shared/email-writer.ts`. A regra de negócio
 * "informe campaign_id, company_ids ou recipient_ids" continua fora do schema,
 * em `index.ts`, porque é uma relação entre campos e já tem resposta própria.
 *
 * Mudança de comportamento declarada: corpo JSON literal `null` agora é 422
 * (`tipo_invalido` em `(corpo)`); antes o `safeParse(entrada ?? {})` o
 * transformava em `{}` e a recusa saía como 400 "Informe campaign_id, ...".
 * Nos dois casos a requisição é recusada — muda só qual erro ela recebe.
 */

import { z } from "https://esm.sh/zod@3.23.8";
import { LIMITE_POR_LOTE, TONS_VALIDOS } from "../_shared/email-writer.ts";

export const BodySchema = z.object({
  // E015: organizacao da tela; ausente usa a padrao do usuario.
  organization_id: z.string().uuid().optional(),
  campaign_id: z.string().uuid().optional(),
  company_ids: z.array(z.string().uuid()).max(LIMITE_POR_LOTE).optional(),
  // Reescrita individual: o drawer de destinatarios pede UM destinatario por
  // vez e o texto precisa ser refeito mesmo que ele ja tenha personalizacao.
  recipient_ids: z
    .array(z.string().uuid())
    .min(1)
    .max(LIMITE_POR_LOTE)
    .optional(),
  template_id: z.string().uuid().optional(),
  tone: z.enum(TONS_VALIDOS).optional(),
  instructions: z.string().max(500).optional(),
  limit: z.number().int().min(1).max(LIMITE_POR_LOTE).optional(),
  dry_run: z.boolean().optional(),
});

export type BodySchema = z.infer<typeof BodySchema>;
