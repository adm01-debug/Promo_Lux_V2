/**
 * Contrato de entrada do `salesforce-sync`.
 *
 * Antes não havia validação: o corpo era lido com `req.json().catch(() => ({}))`
 * e cada campo saía como `as string | undefined`. `org_id` com tipo errado
 * (número, objeto) passava pela checagem de presença e ia para
 * `.eq("organization_id", orgId)`; `action` fora da lista virava "push" em
 * silêncio no `lerAcao`.
 *
 * Mudanças de comportamento declaradas:
 *  - `org_id` ausente agora é 422 (`campo_obrigatorio`) em vez dos dois 400 de
 *    texto diferente ("org_id obrigatorio" / "org_id obrigatorio em modo cron").
 *  - `action` fora de push/pull/both agora é 422 (`valor_nao_aceito`) em vez de
 *    virar "push". O único chamador do front manda só `{ org_id }`
 *    (src/components/lux/settings/CrmPanel.tsx:124-126), então o padrão continua
 *    valendo para ele.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const ACOES = ["push", "pull", "both"] as const;

export const CorpoSalesforceSync = z.object({
  org_id: z.string().trim().min(1),
  company_id: z.string().trim().min(1).optional(),
  action: z.enum(ACOES).default("push"),
});

export type CorpoSalesforceSync = z.infer<typeof CorpoSalesforceSync>;
