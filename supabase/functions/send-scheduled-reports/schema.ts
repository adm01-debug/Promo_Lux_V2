/**
 * Contrato de entrada do `send-scheduled-reports`.
 *
 * Antes o corpo era lido com `req.json().catch(() => ({}))` e só aproveitado
 * quando `typeof body?.report_id === "string"`: corpo não-JSON e `report_id`
 * com tipo errado eram descartados em silêncio — no modo usuário a resposta
 * virava o 400 genérico `report_id_obrigatorio`, e no modo cron o pedido
 * seguia como se nada tivesse sido mandado.
 *
 * `report_id` continua OPCIONAL de propósito: o cron dispara
 * `{"trigger":"cron","at":"…"}` sem ele e processa tudo o que venceu
 * (supabase/migrations/20261212020000_versionar_crons_producao.sql:356), e o
 * 400 `report_id_obrigatorio` (index.ts:392) segue valendo só para o modo
 * usuário. Por isso também não há `.strict()`: o corpo do cron traz campos
 * extras.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoDisparoAgendado = z.object({
  report_id: z.string().trim().min(1).optional(),
});

export type CorpoDisparoAgendado = z.infer<typeof CorpoDisparoAgendado>;
