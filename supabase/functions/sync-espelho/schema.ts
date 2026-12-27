/**
 * Contrato de entrada do `sync-espelho`.
 *
 * Antes não havia validação: o corpo era lido com `req.json()` e, em qualquer
 * falha, virava `{}` (index.ts:446-451). O único campo, `origem`, não tinha
 * checagem de tipo nem de valor: qualquer coisa fora de singu/dp/todas
 * (inclusive número ou objeto) atravessava até o laço e saía como 502 com
 * `{"falhas":[{"erro":"origem desconhecida: …"}]}` — um erro de servidor para
 * um erro do pedido, e com o valor recebido ecoado na resposta.
 *
 * Mudança de comportamento declarada: `origem` fora da lista agora é 422
 * (`valor_nao_aceito`) em vez de 502. O padrão "todas" é preservado, e o corpo
 * continua opcional porque o cron de 6h dispara com `'{}'`
 * (supabase/migrations/20261207270000_cron_sync_espelho.sql:56-71).
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const ORIGENS = ["singu", "dp", "todas"] as const;

export const CorpoSyncEspelho = z.object({
  origem: z.enum(ORIGENS).default("todas"),
});

export type CorpoSyncEspelho = z.infer<typeof CorpoSyncEspelho>;
