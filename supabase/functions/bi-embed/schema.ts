/**
 * Contrato de entrada do `bi-embed`.
 *
 * Antes a checagem do relatório era manual (`ehRelatorio` em `index.ts`) e
 * reprovava com 400 `{ error: "relatorio_invalido", aceitos: [...] }` — formato
 * próprio, que nem dizia qual campo tinha reprovado. O schema mantém o padrão
 * `"summary"` quando o campo não vem (no corpo ou na query) e passa a reprovar
 * no formato único de 422, com a lista de aceitos na mensagem do campo.
 *
 * O `token` NÃO entra aqui de propósito: ele é a credencial deste endpoint
 * (iframe anônimo, `verify_jwt = false`), e credencial ausente, curta ou de
 * outro tipo continua 401 `token_invalido` — isso é contrato de autenticação,
 * não de validação de campo.
 *
 * Mudança de comportamento declarada: `relatorio` fora da lista (ou com tipo
 * errado) agora é 422 em vez de 400. A página `/embed/bi` já normaliza `r`
 * desconhecido para `"summary"` antes de chamar (`src/lib/bi-embed.ts:39-45`),
 * então só requisição montada à mão chega nesse caminho.
 */

import { z } from "https://esm.sh/zod@3.23.8";
import { RELATORIOS } from "../public-api/reports.ts";

export const CorpoBiEmbed = z.object({
  relatorio: z.enum(RELATORIOS).default("summary"),
});

export type CorpoBiEmbed = z.infer<typeof CorpoBiEmbed>;
