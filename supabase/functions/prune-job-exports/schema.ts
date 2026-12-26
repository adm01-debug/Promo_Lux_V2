/**
 * Contrato de entrada do `prune-job-exports`.
 *
 * Antes não existia resposta de erro de validação: o corpo era lido com
 * `await req.json().catch(() => ({}))` (`index.ts:57`), então qualquer coisa
 * fora do contrato virava `{}`, `retencao_dias` não-finito caía no padrão 90
 * (`index.ts:58-61`) e `dry_run` que não fosse exatamente `true` desligava a
 * simulação em silêncio (`index.ts:62`) — ou seja, `{"dry_run":"true"}`
 * APAGAVA de verdade achando que estava simulando.
 *
 * Preservado: corpo ausente continua sendo chamada válida (`corpoVazioComoObjeto`
 * no `index.ts`), `retencao_dias` ausente continua 90 e o CLAMP de 7..3650 com
 * `Math.trunc` continua corrigindo em vez de recusar.
 *
 * Mudança de comportamento declarada: `retencao_dias` não-numérico (inclusive o
 * texto `"90"`, que o `Number()` aceitava) e `dry_run` não-booleano agora são
 * 422. O chamador é o cron `job-exports-retencao-diaria`
 * (`supabase/migrations/20261212020000_versionar_crons_producao.sql:136`), que
 * manda `retencao_dias` como número JSON; os campos extras que ele envia
 * (`trigger`, `at`) seguem aceitos — o objeto não é estrito de propósito.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const RETENCAO_DIAS_PADRAO = 90;
export const RETENCAO_DIAS_MIN = 7;
export const RETENCAO_DIAS_MAX = 3650;

export const EntradaPrune = z.object({
  retencao_dias: z
    .number()
    .default(RETENCAO_DIAS_PADRAO)
    .transform((v) =>
      Math.min(Math.max(Math.trunc(v), RETENCAO_DIAS_MIN), RETENCAO_DIAS_MAX),
    ),
  dry_run: z.boolean().default(false),
});

export type EntradaPrune = z.infer<typeof EntradaPrune>;
