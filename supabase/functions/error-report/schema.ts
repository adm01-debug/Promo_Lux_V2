/**
 * Contrato de entrada do `error-report`.
 *
 * Antes a validação era manual (`texto()` em `index.ts`): só `message` era
 * cobrada, e qualquer outro campo com tipo errado virava `null` em silêncio.
 * O schema mantém o que importava — **truncar em vez de recusar**, porque um
 * stack de 6 KB ainda precisa ser gravado — e passa a recusar tipo errado, que
 * é o que o formato único de 422 existe para relatar.
 *
 * Mudança de comportamento declarada: `origem` fora da lista agora é 422
 * (`valor_nao_aceito`) em vez de virar `"error"`. O único chamador é
 * `src/lib/reportarErro.ts`, que manda sempre um dos quatro valores de tela. A
 * quinta origem, `edge`, vem de `_shared/registrar-erro-da-edge.ts` (E156), e o
 * servidor chama com service_role.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const MAX_MESSAGE = 1000;
export const MAX_STACK = 4000;
export const MAX_URL = 500;
export const MAX_UA = 300;

export const ORIGENS = [
  "error",
  "unhandledrejection",
  "react",
  "query",
  "edge",
] as const;

/** Texto opcional: ausente, nulo ou em branco viram `null`; o resto é truncado. */
const textoOpcional = (max: number) =>
  z
    .string()
    .nullish()
    .transform((v) =>
      typeof v === "string" && v.trim() ? v.slice(0, max) : null,
    );

export const CorpoErroDeCliente = z.object({
  message: z
    .string()
    .trim()
    .min(1)
    .transform((v) => v.slice(0, MAX_MESSAGE)),
  stack: textoOpcional(MAX_STACK),
  origem: z.enum(ORIGENS).default("error"),
  url: textoOpcional(MAX_URL),
  user_agent: textoOpcional(MAX_UA),
  // E156: so a origem 'edge' preenche estes tres; a tela manda sempre nulo.
  edge_function: textoOpcional(120),
  trace_id: z
    .string()
    .nullish()
    .transform((v) =>
      typeof v === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        v.trim(),
      )
        ? v.trim()
        : null,
    ),
  codigo_http: z
    .number()
    .int()
    .min(100)
    .max(599)
    .nullish()
    .transform((v) => (typeof v === "number" ? v : null)),
});

export type CorpoErroDeCliente = z.infer<typeof CorpoErroDeCliente>;
