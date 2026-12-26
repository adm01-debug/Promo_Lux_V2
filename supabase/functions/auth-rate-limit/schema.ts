/**
 * Contrato de entrada do `auth-rate-limit`.
 *
 * Antes a validação era manual (`typeof body?.identifier === "string" ? ... : ""`
 * em `index.ts:23`): identificador com tipo errado virava `""` em silêncio e
 * saía pelo mesmo 400 de "campo ausente", sem dizer o que estava errado.
 *
 * O schema mantém o saneamento que o endpoint já fazia — **trim, minúsculas e
 * truncagem em 254** (limite de e-mail da RFC 5321) —, porque o identificador
 * truncado é a chave do contador de tentativas: recusar em vez de truncar
 * mudaria a chave de quem digita um e-mail longo demais.
 *
 * Mudança de comportamento declarada: `identifier` com tipo errado (número,
 * objeto) e `purpose` não-texto agora são 422 (`tipo_invalido`) em vez de
 * serem ignorados. O único chamador é `src/hooks/useRateLimit.ts:104-107`, que
 * manda `{ identifier }` ou `{ identifier, purpose: "login" }`.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Limite de e-mail por RFC 5321. Era `MAX_IDENTIFIER_LEN` em `index.ts:11`. */
export const MAX_IDENTIFIER_LEN = 254;

export const CorpoRateLimit = z.object({
  /** E-mail digitado. Vira a chave `${identifier}|${ip}` do contador. */
  identifier: z
    .string()
    .trim()
    .min(1)
    .transform((v) => v.toLowerCase().slice(0, MAX_IDENTIFIER_LEN)),
  /** Só o valor exato `"login"` registra a tentativa (`index.ts:76`). */
  purpose: z.string().optional(),
});

export type CorpoRateLimit = z.infer<typeof CorpoRateLimit>;
