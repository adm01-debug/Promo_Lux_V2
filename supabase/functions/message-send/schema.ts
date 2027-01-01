/**
 * Contrato de entrada do `message-send` (modo usuário; no modo cron o corpo não
 * é lido — a entrada vem de `message_logs`, `index.ts:245-250`).
 *
 * O schema já existia em `index.ts:56-63`, mas a falha saía no formato próprio
 * `{ error: <primeira issue>, campo: <path[0]> }` (`index.ts:295-298`): uma
 * issue por vez, sem código estável. Aqui ele passa a responder no 422 único,
 * com a lista completa de campos.
 *
 * Mudança de comportamento declarada: `channel_id` e `body` eram `.optional()`
 * no schema e recusados logo depois com 400 de texto próprio
 * (`index.ts:300-301`) — agora são obrigatórios no schema e reprovam no mesmo
 * 422 dos demais campos. Os limites são os que já estavam no código: nada de
 * novo foi acrescentado.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Teto do texto no WhatsApp. Também é onde o envio trunca (`index.ts:335`). */
export const LIMITE_TEXTO_WHATSAPP = 4096;

export const CorpoSchema = z.object({
  channel_id: z.string().uuid(),
  // E015: organizacao da tela; ausente usa a padrao do usuario.
  organization_id: z.string().trim().min(1).optional(),
  to: z.string().min(8, "Informe o telefone com DDD").optional(),
  body: z
    .string()
    .min(1, "Mensagem vazia")
    .max(LIMITE_TEXTO_WHATSAPP, "Mensagem longa demais"),
  dedupe_key: z.string().max(200).optional(),
  campaign_id: z.string().uuid().optional(),
  recipient_id: z.string().uuid().optional(),
});

export type CorpoSchema = z.infer<typeof CorpoSchema>;
