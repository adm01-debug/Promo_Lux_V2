/**
 * Contrato de entrada do `mcp-query`.
 *
 * Antes não havia schema: o corpo era só uma anotação de tipo (antigo
 * `index.ts:243`) e a validação era imperativa. Dois furos que isso deixava:
 *
 *   * `sql` com tipo errado derrubava a função — `body.sql ?? ""` devolvia o
 *     número e `sql.trim()` (`index.ts:309`) lançava `TypeError`, virando 500
 *     em vez de um erro de campo;
 *   * `admin.path` ausente ou vazio devolvia 400
 *     `{"error":"admin.path obrigatorio"}` (`index.ts:264`), um formato só
 *     deste endpoint.
 *
 * O que NÃO muda: nenhum campo vira obrigatório no schema. "Sem `sql`, sem
 * `sql_b64` e sem `admin`" continua sendo o 400 `empty sql` de `index.ts`,
 * porque a exigência é de UM dos três — isso o objeto zod não expressa sem
 * mudar as três mensagens. O teto/piso de `limit` também fica fora: o código
 * não tem nenhum (`Number(body.limit) || 100`), e inventar um aqui mudaria o
 * que o chamador pode pedir.
 *
 * O objeto não é estrito de propósito: `allow_all_rows` aparece só na anotação
 * de tipo antiga e nunca foi lido — quem ainda o mandar continua passando.
 *
 * Mudança de comportamento declarada: `limit` como texto (`"50"`) agora é 422
 * `tipo_invalido`. Antes `Number("50")` aceitava, e `Number("abc")` caía no
 * padrão 100 sem avisar.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoConsultaMcp = z.object({
  sql: z.string().optional(),
  sql_b64: z.string().optional(),
  limit: z.number().optional(),
  admin: z
    .object({
      path: z.string().min(1),
      method: z.string().min(1).optional(),
      body: z.unknown().optional(),
    })
    .optional(),
});

export type CorpoConsultaMcp = z.infer<typeof CorpoConsultaMcp>;
