/**
 * Contrato de entrada do `oracle-push-crm`.
 *
 * Esta era a única das funções do Oracle que já recusava corpo fora de
 * contrato, mas em três formatos de 400 diferentes: `contact_ids_vazio`
 * (`index.ts:81`) e o texto livre `contact_ids acima do limite de 50`
 * (`index.ts:82-84`) — sem dizer qual campo reprovou num formato estável. Além
 * disso o filtro `typeof x === "string"` (`index.ts:78-80`) DESCARTAVA elemento
 * de tipo errado antes de contar, então `contact_ids: [1, 2]` virava `[]` e
 * saía como "vazio".
 *
 * Preservado: `crm_company_id` em branco continua virando `null` (o funil então
 * deduz a empresa pelo domínio do e-mail, `_shared/crm-funil.ts:143-170`) e o
 * `.trim()` continua sendo aplicado.
 *
 * Mudança de comportamento declarada: elemento de `contact_ids` com tipo errado
 * e `crm_company_id` não-texto agora são 422 em vez de sumirem em silêncio.
 * `crm_owner_id` e `organization_id` continuam aceitos e ignorados (o objeto
 * não é estrito de propósito): estão no contrato antigo e nenhum é lido pelo
 * handler. O chamador é `src/hooks/useOracleV2.ts:237` (`useOraclePushCrm`).
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Tamanho máximo do lote. */
export const LIMITE_LOTE = 50;

export const EntradaPushCrm = z.object({
  contact_ids: z.array(z.string().min(1)).min(1).max(LIMITE_LOTE),
  /** Ausente, nulo ou em branco viram `null`; o resto vai sem `trim` sobrando. */
  crm_company_id: z
    .string()
    .nullish()
    .transform((v) => (typeof v === "string" && v.trim() ? v.trim() : null)),
});

export type EntradaPushCrm = z.infer<typeof EntradaPushCrm>;
