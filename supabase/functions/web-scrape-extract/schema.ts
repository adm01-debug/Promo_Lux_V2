/**
 * Contrato de entrada do `web-scrape-extract`.
 *
 * Mesmos campos e limites do `BodySchema` que estava em `index.ts:25-29`. O
 * que muda é a resposta da recusa: antes
 * `400 { error: "invalid_body", details: <flatten do zod> }` (`index.ts:62`),
 * um formato que muda com a versão da biblioteca e não nomeia o campo de forma
 * estável; agora o 422 do formato único, com a lista de campos.
 *
 * `instruction` mantém o `.default()`: omitir o campo continua valendo e o
 * prompt segue com o texto padrão (`index.ts:103`).
 *
 * Mudança de comportamento declarada: corpo que não é JSON deixa de cair no
 * mesmo `invalid_body` (o `req.json().catch(() => null)` de `index.ts:61`
 * entregava `null` ao schema) e passa a responder 400 `json_invalido`, que é o
 * código para corpo que o parser não leu.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const MAX_INSTRUCTION = 1000;

export const INSTRUCTION_PADRAO =
  "Extraia os campos do schema a partir do markdown.";

export const CorpoScrapeExtract = z.object({
  task_id: z.string().uuid(),
  schema: z.record(z.unknown()),
  instruction: z
    .string()
    .min(1)
    .max(MAX_INSTRUCTION)
    .default(INSTRUCTION_PADRAO),
});

export type CorpoScrapeExtract = z.infer<typeof CorpoScrapeExtract>;
