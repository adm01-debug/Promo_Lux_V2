/**
 * Contrato de entrada do `oracle-pull-crm`.
 *
 * Antes não havia validação alguma: `contact_ids` que não fosse array virava
 * `[]` em silêncio — e lista vazia é o MODO VARREDURA, então um filtro com tipo
 * errado devolvia 200 varrendo a organização inteira em vez de recusar
 * (`index.ts:68-70`). `limite` que não fosse número caía no padrão 50
 * (`index.ts:71`). Quem integrava não tinha como saber que o pedido foi trocado.
 *
 * Preservado de propósito: `limite` ausente continua 50 e o CLAMP de 1..50
 * continua CORRIGINDO em vez de recusar — o valor vem de contador de tela e
 * cortar é o comportamento de que o chamador depende. O corte da lista em
 * `limite` itens segue no `index.ts`.
 *
 * Mudança de comportamento declarada: tipo errado (`contact_ids: "x"`,
 * `limite: "10"`) agora é 422 em vez de virar varredura ou padrão. O único
 * chamador é `src/hooks/useOracleV2.ts:291` (`useCrmPull`), que manda
 * `{ contact_ids: string[], limite?: number }`.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Teto do lote, também usado para cortar a lista no `index.ts`. */
export const LIMITE = 50;

export const EntradaPullCrm = z.object({
  /** Lista vazia (ou ausente) = varredura dos contatos já pareados. */
  contact_ids: z.array(z.string().min(1)).default([]),
  limite: z
    .number()
    .default(LIMITE)
    .transform((v) => Math.min(Math.max(1, v), LIMITE)),
});

export type EntradaPullCrm = z.infer<typeof EntradaPullCrm>;
