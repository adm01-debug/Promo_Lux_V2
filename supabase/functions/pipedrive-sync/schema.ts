/**
 * Contrato de entrada do `pipedrive-sync`.
 *
 * Antes a validação era só presença: `org_id` ausente virava 400 com texto
 * livre — `{"error":"org_id obrigatorio"}` no caminho JWT (`index.ts:62`) e
 * `{"error":"org_id obrigatorio em modo cron"}` no caminho cron
 * (`index.ts:82-84`) —, e `company_id` era lido com `as string | undefined`
 * (`index.ts:61`), então número ou objeto seguia direto para o `.eq('id', ...)`
 * do PostgREST e só estourava lá dentro.
 *
 * Preservado: `action` ausente continua sendo `"push"`, como `lerAcao`
 * (`index.ts:28-30`) fazia.
 *
 * Mudança de comportamento declarada: `action` fora de push/pull/both agora é
 * 422 em vez de virar `"push"` em silêncio — um pedido de `pull` escrito errado
 * executava o push, o lado oposto do que o chamador pediu. Chamadores: o cron
 * diário (`supabase/migrations/20261213190000_cron_sync_crm_diario.sql:96-97`,
 * que manda `{ org_id, action: "both" }`) e o front em
 * `src/components/lux/settings/crm-conectores.ts:98`.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Ações aceitas: push (padrão), pull, ou os dois. */
export const ACOES = ["push", "pull", "both"] as const;

export const EntradaPipedriveSync = z.object({
  org_id: z.string().min(1),
  company_id: z.string().min(1).optional(),
  action: z.enum(ACOES).default("push"),
});

export type EntradaPipedriveSync = z.infer<typeof EntradaPipedriveSync>;
