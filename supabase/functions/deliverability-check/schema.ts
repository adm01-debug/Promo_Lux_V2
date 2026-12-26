/**
 * Contrato de entrada do `deliverability-check`.
 *
 * O schema zod já existia dentro de `index.ts` (`DeliverabilitySchema`); aqui
 * ele só muda de arquivo, campo a campo igual, para o endpoint passar a
 * responder a falha de validação no formato único de 422 em vez do
 * `400 { error: "Input inválido", details: <flatten do zod> }`.
 *
 * Nada no que é aceito muda: `domain` segue obrigatório com min/max/regex e
 * `dkim_selector` segue opcional com padrão `"default"`. Muda só o corpo e o
 * status da recusa — quem integra passa a saber QUAL campo reprovou.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const DeliverabilitySchema = z.object({
  domain: z
    .string()
    .min(3)
    .max(255)
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9.-]+[a-zA-Z0-9]$/, "Domínio inválido"),
  dkim_selector: z
    .string()
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/, "Seletor DKIM inválido")
    .optional()
    .default("default"),
});

export type DeliverabilitySchema = z.infer<typeof DeliverabilitySchema>;
