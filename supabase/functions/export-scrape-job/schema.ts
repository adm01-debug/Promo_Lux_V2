/**
 * Contrato de entrada do `export-scrape-job`.
 *
 * Antes a validação era manual, com `UUID_RE` (`index.ts:15`) e três literais de
 * 400 diferentes: "JSON invalido" (`:65`), "export_id invalido" (`:72`) e
 * "job_id invalido" (`:116-118`). E `status` fora da lista não dava erro: virava
 * `"all"` em silêncio (`:119`), então quem pedia `status: "procesado"` recebia o
 * CSV inteiro achando que era o filtrado.
 *
 * Os dois modos do mesmo POST continuam: `export_id` preenchido é modo rebaixar
 * (baixa o CSV já gravado) e `job_id` nem chega a ser lido; ausente ou vazio é
 * modo criar, que exige `job_id`. Por isso os dois campos são opcionais no
 * objeto e a exigência "informe um dos dois" fica no `.refine`, apontada em
 * `job_id` — o campo do modo padrão. Texto em branco segue valendo como ausente,
 * que é como o modo é escolhido hoje (`String(body.export_id ?? "").trim()`).
 *
 * Mudança de comportamento declarada: `status` fora de
 * `all|processed|unprocessed` agora é 422 (`valor_nao_aceito`). O único chamador
 * é `src/components/lux/ScrapeResultsView.tsx:274`, que manda sempre um dos três
 * (o estado `statusFilter` é tipado com esses valores, `:62`).
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** UUID opcional em que vazio vale como ausente — é o seletor de modo. */
const uuidOpcional = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined))
  .pipe(z.string().uuid().optional());

export const CorpoExportarJob = z
  .object({
    export_id: uuidOpcional,
    job_id: uuidOpcional,
    status: z.enum(["all", "processed", "unprocessed"]).default("all"),
  })
  .refine((v) => Boolean(v.export_id || v.job_id), {
    path: ["job_id"],
    message: "Informe job_id (modo criar) ou export_id (modo rebaixar).",
  });

export type CorpoExportarJob = z.infer<typeof CorpoExportarJob>;
