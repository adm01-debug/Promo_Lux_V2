/**
 * Contrato de entrada do `lead-score-ai`.
 *
 * Antes a validação era manual e cobria um caso só: `if (!stakeholder_id)`
 * (`index.ts:73-74`, 400 `{"error":"stakeholder_id obrigatorio"}`). Qualquer
 * valor truthy passava — número, objeto, `"   "` — e seguia para
 * `.eq("id", stakeholder_id)`, onde virava 404 "Stakeholder nao encontrado"
 * (`index.ts:85`) em vez de dizer que o campo estava errado.
 *
 * O schema cobra o que o código já cobrava (presença) e passa a recusar tipo
 * errado e texto em branco, que é o que o formato único de 422 existe para
 * relatar. Não há checagem de UUID aqui porque o código nunca teve uma: um id
 * que não é UUID continua chegando à consulta e devolvendo 404 — mudar isso
 * seria inventar restrição que o endpoint não tem.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoLeadScore = z.object({
  stakeholder_id: z.string().trim().min(1),
});

export type CorpoLeadScore = z.infer<typeof CorpoLeadScore>;
