/**
 * Contrato de entrada do `technographics-detect`.
 *
 * Antes a validação era manual e só checava presença: `if (!company_id)`
 * (index.ts:103). `company_id` com tipo errado passava e quebrava depois no
 * PostgREST, voltando como 404 `company_not_found`; `website_url` com tipo
 * errado chegava ao `normalizeUrl` e ao `fetch`; `organization_id` com tipo
 * errado ia para `.eq("organization_id", …)`.
 *
 * O schema passa a recusar tipo errado e texto vazio. Os três campos seguem
 * sem validação de uuid/URL de propósito: a empresa é conferida pela leitura
 * escopada por organização (index.ts:147-153) e a URL pelo `assertSafeOutboundUrl`
 * (index.ts:161-164), que são as checagens que realmente protegem a função.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoTechnographics = z.object({
  company_id: z.string().trim().min(1),
  website_url: z.string().trim().min(1).optional(),
  organization_id: z.string().trim().min(1).optional(),
});

export type CorpoTechnographics = z.infer<typeof CorpoTechnographics>;
