/**
 * Contrato de entrada do `lusha-decision-makers`.
 *
 * Antes não havia schema: a validação era manual, com os helpers `str`/`num`/
 * `bool` (`index.ts:63-69`) e checagens imperativas, e devolvia 400 num
 * formato só deste endpoint (`{"error":{"code","message","detail"},
 * "correlation_id"}`, `index.ts:318-319`). Tipo errado não reprovava:
 * `cache_ttl_hours: "24"` e `force_refresh: "true"` caíam no padrão em
 * silêncio (`index.ts:371-372`), e `domains: [1, 2]` virava "nenhum domínio
 * válido" em vez de dizer que o item não é texto.
 *
 * O que o schema PRESERVA de propósito:
 *   * `cache_ttl_hours` continua sendo grampeado em `index.ts:371`
 *     (0..720, padrão 24) — o teto é de quem usa, não do contrato;
 *   * `bitrix_card_id` e `company_linkedin_url` continuam aceitando `null` e
 *     texto em branco, que `str()` transforma em `null`. O chamador real manda
 *     `company_linkedin_url: l.value || null`
 *     (`src/components/lux/LushaIntelligenceView.tsx:817`): recusar `null`
 *     quebraria a tela;
 *   * normalização de domínio, lista de redes sociais recusadas e formato do
 *     domínio ficam em `index.ts` — devolvem ao chamador QUAIS domínios
 *     reprovaram (`detail: { blocked } / { malformed }`), que o formato único
 *     de 422 não carrega.
 *
 * Mudança de comportamento declarada: item de `domains` que não seja texto
 * não vazio agora é 422 por item (`domains[0]`), em vez de ser descartado em
 * silêncio e virar 400 `empty_domains` (`index.ts:337-338`); e
 * `cache_ttl_hours`/`force_refresh` com tipo errado passam a reprovar em vez
 * de cair no padrão.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoDecisores = z.object({
  domains: z.array(z.string().trim().min(1)).min(1),
  organization_id: z.string().trim().min(1).nullish(),
  bitrix_card_id: z.string().nullish(),
  cache_ttl_hours: z.number().optional(),
  force_refresh: z.boolean().optional(),
  company_linkedin_url: z.string().nullish(),
});

export type CorpoDecisores = z.infer<typeof CorpoDecisores>;
