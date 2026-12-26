/**
 * Contrato de entrada do `cnpj-enrich`.
 *
 * O schema já existia dentro do `index.ts` (`BodySchema`), mas a falha saía em
 * 400 `{ error: "invalid_body", details: <flatten do zod> }` — formato que muda
 * com a versão da biblioteca e que obriga quem integra a interpretar o zod. Os
 * limites são os MESMOS de antes (11 a 20 caracteres, contando máscara); só o
 * formato da resposta muda.
 *
 * O segundo portão continua fora do schema de propósito: os dígitos
 * verificadores (`isValidCnpj` em `index.ts`) seguem devolvendo 400
 * `invalid_cnpj`, que é código próprio que o front já trata
 * (`src/hooks/useCnpjEnrich.ts`).
 *
 * Mudança de comportamento declarada: `cnpj` ausente, vazio, com tipo errado ou
 * fora de 11..20 caracteres agora é 422 unificado em vez de 400 `invalid_body`,
 * e corpo que não é JSON é 400 `json_invalido` em vez de 500 `internal_error`.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const MIN_CNPJ = 11;
export const MAX_CNPJ = 20;

export const CorpoCnpjEnrich = z.object({
  cnpj: z.string().min(MIN_CNPJ).max(MAX_CNPJ),
});

export type CorpoCnpjEnrich = z.infer<typeof CorpoCnpjEnrich>;
