/**
 * Contrato de entrada do `hubspot-sync`.
 *
 * Antes não havia schema nenhum: `index.ts:437` e `:453` liam o corpo com
 * `await req.json().catch(() => ({}))` e a única checagem era a presença de
 * `org_id` (400 `{"error":"org_id obrigatorio"}` em `:441`, e
 * `"org_id obrigatorio em modo cron"` em `:455`). `company_id` entrava sem
 * conferência alguma e `action` passava por `normalizarAcao`
 * (`mapeamento.ts:19-22`), que devolve `"push"` para qualquer valor fora de
 * `pull`/`both` — inclusive número, objeto e `"pul"` com erro de digitação.
 *
 * Mudança de comportamento declarada: `action` fora de `push|pull|both` agora é
 * 422 (`valor_nao_aceito`) em vez de virar `"push"` em silêncio, ou seja, em vez
 * de empurrar dados para o CRM quando pediram outra coisa. O trim e o
 * minúsculas de `normalizarAcao` continuam: `" BOTH "` segue valendo.
 *
 * `org_id` e `company_id` ficam sem checagem de UUID de propósito — o código
 * nunca teve uma. Id com formato inválido continua caindo no `.single()` de
 * `org_integrations` e saindo como 400 "HubSpot nao configurado para esta org"
 * (`index.ts:468`); transformar isso em 422 seria inventar restrição.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Mesma normalização de `normalizarAcao`: trim + minúsculas antes do enum. */
const acao = z
  .string()
  .transform((v) => v.trim().toLowerCase())
  .pipe(z.enum(["push", "pull", "both"]))
  .default("push");

export const CorpoHubspotSync = z.object({
  org_id: z.string().trim().min(1),
  company_id: z.string().trim().min(1).optional(),
  action: acao,
});

export type CorpoHubspotSync = z.infer<typeof CorpoHubspotSync>;
