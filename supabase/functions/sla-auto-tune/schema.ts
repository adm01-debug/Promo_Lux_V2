/**
 * Contrato de entrada do `sla-auto-tune`.
 *
 * Antes não havia erro de validação nenhum: os três parâmetros passavam por
 * `clampInt` (index.ts:25-29), que fazia `Number(value)` e, em qualquer valor
 * não numérico, voltava ao padrão em silêncio. Quem chamasse com
 * `{"hours":"muitas"}` recebia 200 achando que tinha ajustado a janela.
 *
 * O schema mantém o que importava — **o clamp e o truncamento**, porque o cron
 * de produção manda os valores e quem opera não deve receber erro por pedir
 * 1000 horas — e passa a recusar tipo errado, que é o que o formato único de
 * 422 existe para relatar.
 *
 * Mudança de comportamento declarada: valor não numérico (inclusive número em
 * texto, como `"168"`) agora é 422 (`tipo_invalido`) em vez de cair no padrão.
 * O cron de produção manda números de verdade
 * (supabase/migrations/20261207213000_agenda_das_automacoes.sql:252-255, job
 * `sla-auto-tune-daily`: `{"hours":168,"min_drift_pct":20,"at":"…"}`), e o `at`
 * extra é o motivo de não haver `.strict()`.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Inteiro com faixa: fora dos limites é preso ao limite, como o `clampInt`. */
const inteiroPreso = (min: number, max: number) =>
  z.number().transform((v) => Math.min(max, Math.max(min, Math.trunc(v))));

export const CorpoAutoTune = z.object({
  hours: inteiroPreso(1, 720).default(168),
  min_drift_pct: inteiroPreso(1, 100).default(20),
  blocked_threshold: inteiroPreso(1, 30).default(3),
});

export type CorpoAutoTune = z.infer<typeof CorpoAutoTune>;
