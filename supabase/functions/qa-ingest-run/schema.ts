/**
 * Contrato de entrada do `qa-ingest-run` (resultado de suíte vindo do CI).
 *
 * Substitui o type guard `validate()` do `index.ts`, que devolvia só
 * `invalidIndexes` — o CI descobria QUAL execução foi recusada, nunca QUAL
 * campo. Com o schema, a v2 responde campo a campo (`0.tests_total:
 * tipo_invalido`), que é o que faz alguém arrumar o workflow em vez de
 * reenviar.
 *
 * O corpo aceita um objeto só ou uma lista deles, como antes: o `preprocess`
 * embrulha o objeto único, então o caminho do campo sai sempre indexado.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const TIPOS_DE_SUITE = [
  "unit",
  "edge",
  "e2e",
  "integration",
  "lint",
  "typecheck",
] as const;

/** Contagem: inteiro finito não negativo (o guard antigo exigia o mesmo). */
const contagem = z.number().finite().nonnegative();

export const ExecucaoDeSuite = z.object({
  kind: z.enum(TIPOS_DE_SUITE),
  tests_total: contagem,
  tests_passed: contagem,
  tests_failed: contagem,
  duration_ms: contagem,
  tests_skipped: z.number().finite().nonnegative().optional(),
  coverage_pct: z.number().finite().min(0).max(100).nullish(),
  round: z.number().finite().nullish(),
  suite: z.string().nullish(),
  commit_sha: z.string().nullish(),
  branch: z.string().nullish(),
  metadata: z.record(z.unknown()).optional(),
  run_key: z.string().nullish(),
});

export const CorpoQaIngest = z.preprocess(
  (v) => (Array.isArray(v) ? v : [v]),
  z.array(ExecucaoDeSuite).min(1),
);

export type ExecucaoDeSuite = z.infer<typeof ExecucaoDeSuite>;

/**
 * Revogacao de token (`action: "revoke"`).
 *
 * Antes o corpo era lido cru e um `id` que nao fosse texto era descartado em
 * silencio: a chamada seguia e revogava TODOS os tokens ativos. O schema mantem
 * o "sem `id` = revoga todos" (e o uso do botao) e passa a recusar `id` de tipo
 * ou formato errado, para que um corpo torto nao apague mais do que o pedido.
 */
export const CorpoRevogarToken = z.object({
  id: z.string().uuid().optional(),
});

export type CorpoRevogarToken = z.infer<typeof CorpoRevogarToken>;
