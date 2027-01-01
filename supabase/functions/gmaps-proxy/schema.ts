/**
 * Contrato de entrada do `gmaps-proxy`.
 *
 * O endpoint já validava com zod, mas respondia pelo helper `badRequest`
 * (`index.ts:139-144`): 400 `{"error":"Invalid input","details":<detalhe>}`, com
 * `details` em três formatos diferentes conforme o ponto da recusa — um texto
 * fixo para `action` (`:596-598`, que ainda por cima lista seis ações enquanto o
 * enum aceita sete, esquecendo `cancel`), `parsed.error.flatten().fieldErrors`
 * nas ações de corpo (`:770`, `:1184`, `:1374`) e um objeto montado à mão para
 * `id` e `format` (`:1073`, `:1138`, `:1269`, `:1272`). Pior caso: o `.refine`
 * do geocode não tem `path`, então sua mensagem cai em `formErrors` e o cliente
 * recebia literalmente `{"error":"Invalid input","details":{}}` — nenhuma
 * informação sobre o que mandar.
 *
 * Aqui os schemas ficam reunidos e a resposta de validação passa a ser a única
 * da camada (422 com `fields`). Os campos, tipos, faixas e padrões são os mesmos
 * de antes; `CorpoCriarJob` é o `CreateScrapeJobSchema` compartilhado, que
 * `gmaps-places-search` também usa, reexportado para ficar junto dos demais.
 *
 * Mudanças de comportamento declaradas:
 *  - a mensagem do `.refine` do geocode agora chega ao cliente, em `fields`
 *    (`(corpo)`/`valor_invalido`), em vez de sumir num `details` vazio;
 *  - corpo que não é JSON em `create` e `sync-results` agora é 400
 *    `json_invalido` em vez de 500 com a mensagem do `SyntaxError`
 *    (`index.ts:768` e `:1182` chamavam `await req.json()` sem `catch`).
 *
 * `id` e `format` vêm da query string, não do corpo, e por isso são validados
 * como objeto montado a partir de `searchParams` — assim a resposta nomeia o
 * parâmetro que reprovou, como fazia o `details` montado à mão.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export { CreateScrapeJobSchema as CorpoCriarJob } from "../_shared/schemas.ts";

/** Ação pedida na query string. `cancel` sempre foi aceita; agora aparece. */
export const ParametrosAcao = z.object({
  action: z.enum([
    "list",
    "create",
    "delete",
    "cancel",
    // E038 (A-087): reenfileira a busca cancelada/falha em `scrape_queue`
    // depois de limpar o `external_id` (o fornecedor antigo nao manda mais).
    "retry",
    "sync-results",
    "export",
    "geocode",
  ]),
});

/** `?id=` das ações cancel e delete. */
export const ParametrosId = z.object({
  id: z.string().uuid(),
});

/** `?id=` e `?format=` da ação export. Ausente ou vazio continua virando csv. */
export const ParametrosExport = z.object({
  id: z.string().uuid(),
  format: z
    .string()
    .transform((v) => v.toLowerCase())
    .pipe(z.enum(["csv", "json"]))
    .default("csv"),
});

export const CorpoSyncResults = z.object({
  job_id: z.string().uuid("Invalid job_id"),
});

export const CorpoGeocode = z
  .object({
    locations: z.array(z.string().min(1).max(300)).max(50).optional(),
    company_ids: z.array(z.string().uuid()).max(50).optional(),
  })
  .refine(
    (v) => (v.locations?.length ?? 0) + (v.company_ids?.length ?? 0) > 0,
    { message: "Informe locations ou company_ids" },
  );

export type CorpoSyncResults = z.infer<typeof CorpoSyncResults>;
export type CorpoGeocode = z.infer<typeof CorpoGeocode>;
