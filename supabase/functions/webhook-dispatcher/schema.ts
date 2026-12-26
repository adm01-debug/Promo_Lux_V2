/**
 * Contrato de entrada do `webhook-dispatcher`.
 *
 * Antes não havia validação nenhuma: `req.json().catch(() => ({}))`
 * (`index.ts:75`) transformava corpo inválido em `{}` em silêncio, e o valor de
 * `delivery_id` ia cru para `.eq("id", ...)` — uuid mal formado saía como 500
 * com a mensagem crua do Postgres (`index.ts:100-104`).
 *
 * `delivery_id` continua opcional e sem restrição de formato: opcional porque
 * ausente significa "modo lote" para o cron, e sem regex porque o código nunca
 * teve um. Quem exige o campo é o caminho do usuário autenticado, que segue
 * devolvendo 403 `forbidden_bulk_dispatch` em `index.ts:88-94` — ali o chamador
 * já é conhecido.
 *
 * Mudança de comportamento declarada: corpo não-JSON e `delivery_id` com tipo
 * errado ou vazio agora são 400 `json_invalido` / 422 em vez de virarem modo
 * lote em silêncio. `POST` sem corpo continua válido
 * (`corpoVazioComoObjeto`), que é como o cron dispara o lote.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoDisparoWebhook = z.object({
  /** Entrega única (replay manual). Ausente = lote de até 25 pendentes. */
  delivery_id: z.string().min(1).optional(),
});

export type CorpoDisparoWebhook = z.infer<typeof CorpoDisparoWebhook>;
