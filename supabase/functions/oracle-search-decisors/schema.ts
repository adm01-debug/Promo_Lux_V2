/**
 * Contrato de entrada do `oracle-search-decisors`.
 *
 * O schema já existia (`InputSchema`, antes em `index.ts:73-84`), mas rodava com
 * `.parse` dentro de um `try/catch` que devolvia 400
 * `{"error":"bad_input","detail":"<err.message>"}` (`index.ts:129-131`): a
 * mensagem bruta do zod, cujo formato muda entre versões da biblioteca, e o
 * MESMO catch cobria JSON quebrado e campo errado — quem integra não conseguia
 * distinguir os dois nem saber qual campo reprovou.
 *
 * Os campos e os limites são os mesmos de antes, sem nenhuma restrição nova.
 *
 * Mudança de comportamento declarada: campo errado agora é 422 com a lista
 * `fields` (era 400 `bad_input`), e corpo que não é JSON é 400 `json_invalido`
 * (era o mesmo 400 `bad_input`).
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const EntradaBuscaDecisores = z.object({
  company_name: z.string().min(2).max(200),
  departments: z.array(z.string().min(1).max(80)).min(1).max(20),
  organization_id: z.string().uuid(),
  company_id: z.string().uuid().optional(),
  session_id: z.string().uuid().optional(),
  max_per_department: z.number().int().min(1).max(50).default(25),
  // Aceitos e IGNORADOS: o funil proprio nao usa id de card do Bitrix. Ficam no
  // contrato so para nao quebrar chamador antigo; nada e gravado a partir deles.
  bitrix_company_id: z.string().min(1).max(32).optional(),
  bitrix_user_id: z.string().min(1).max(32).optional(),
});

export type EntradaBuscaDecisores = z.infer<typeof EntradaBuscaDecisores>;
