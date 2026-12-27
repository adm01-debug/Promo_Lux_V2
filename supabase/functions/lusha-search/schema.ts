/**
 * Contrato de entrada do `lusha-search`.
 *
 * O esquema já existia (`SearchSchema`, antigo `index.ts:53-61`) e nenhum
 * limite mudou. O que muda é a RESPOSTA da falha: era 400
 * `{ "error": "Invalid input", "details": <flatten().fieldErrors do zod> }`
 * (`index.ts:273-276`) — formato interno da biblioteca, que muda entre
 * versões e não tem código estável por campo. Agora é o 422 único, com
 * `fields` e um código por campo.
 *
 * Mudança de comportamento declarada: corpo que não é JSON vira 400
 * `json_invalido` em vez de 400 `{"error":"Invalid JSON body"}`
 * (`index.ts:280-283`) — mesmo status, corpo no formato único.
 *
 * O 422 de departamento sem mapeamento (`index.ts:390-398`) NÃO é validação de
 * schema: depende do `DEPT_MAP` de `_shared/departmentMap.ts` e devolve a lista
 * do que não casou. Fica onde está.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoBusca = z.object({
  company_name: z.string().min(1).max(255),
  departments: z.array(z.string().min(1).max(100)).min(1).max(10),
  company_id: z.string().uuid().optional(),
  organization_id: z.string().uuid().optional(),
  bitrix_card_id: z.string().optional(),
  bitrix_user_id: z.string().optional(),
  session_size: z.number().int().min(1).max(25).default(20),
});

export type CorpoBusca = z.infer<typeof CorpoBusca>;
