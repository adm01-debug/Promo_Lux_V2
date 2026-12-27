/**
 * Contrato de entrada do `push-send`.
 *
 * Antes a validação era manual: `title` e `body` passavam por
 * `(corpo.x ?? "").trim()` com um 400 único ("Informe title e body.") e o
 * resto do corpo não era checado — `user_ids` com um número dentro ia direto
 * para `.in("user_id", ...)` e `url`/`tag` com tipo errado entravam no payload
 * da notificação. O schema mantém os padrões que o `index.ts` já aplicava
 * (`url` → "/", `tag` → "lux-ia") e passa a recusar tipo errado e texto vazio,
 * que é o que o formato único de 422 existe para relatar.
 *
 * `organization_id` continua OPCIONAL de propósito: no modo usuário ele é
 * resolvido pelo vínculo em `organization_members` (index.ts:93-101), e o 400
 * "organization_id obrigatorio." (index.ts:104-105) segue respondendo quando
 * nem o corpo nem o vínculo trazem um.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoEnvioPush = z.object({
  title: z.string().trim().min(1),
  body: z.string().trim().min(1),
  organization_id: z.string().trim().min(1).optional(),
  user_ids: z.array(z.string().trim().min(1)).optional(),
  url: z.string().min(1).default("/"),
  tag: z.string().min(1).default("lux-ia"),
});

export type CorpoEnvioPush = z.infer<typeof CorpoEnvioPush>;
