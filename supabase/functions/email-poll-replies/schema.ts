/**
 * Contrato de entrada do `email-poll-replies`.
 *
 * Antes não havia validação nenhuma: os três campos saíam de
 * `await req.json().catch(() => ({}))` (`index.ts:88`) sem checagem de tipo —
 * `account_id` com número ia direto para `.eq("id", ...)` e voltava como erro
 * do PostgREST, e `scope_type` fora da lista era ignorado em silêncio.
 *
 * O que NÃO muda de propósito: todos os campos continuam opcionais e o corpo
 * continua sendo lido só no `POST`. Como `POST` sem corpo é chamada válida (é
 * assim que o agendador pede o polling de todas as contas ativas), a validação
 * roda com `corpoVazioComoObjeto: true`.
 *
 * Mudanças de comportamento declaradas (o que hoje passa em silêncio):
 *  - corpo não-JSON agora é 400 `json_invalido`; antes o `.catch(() => ({}))`
 *    o transformava em `{}` e o polling seguia como se nada tivesse vindo.
 *  - `account_id` não-texto ou vazio agora é 422; antes um `""` valia como
 *    "nenhum filtro" e, no caminho de cron, varria todas as contas.
 *  - `scope_type` fora de `user`/`organization` agora é 422
 *    (`valor_nao_aceito`); antes era descartado sem erro.
 *  - `force_retry` não-booleano agora é 422; antes a comparação `=== true` o
 *    tratava como `false`.
 * O chamador do front (`EmailAccountsPanel.tsx:175`) manda
 * `{ account_id, force_retry }`, dentro do contrato.
 *
 * `account_id` fica como texto não-vazio, e não `uuid()`: o código atual não
 * checa formato, e apertar isso aqui seria um limite novo.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const ESCOPOS = ["user", "organization"] as const;

export const CorpoPollReplies = z.object({
  account_id: z.string().min(1).nullish(),
  scope_type: z.enum(ESCOPOS).nullish(),
  force_retry: z.boolean().optional(),
});

export type CorpoPollReplies = z.infer<typeof CorpoPollReplies>;
