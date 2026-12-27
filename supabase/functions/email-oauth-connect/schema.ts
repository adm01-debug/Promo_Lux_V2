/**
 * Contrato de entrada do `email-oauth-connect`.
 *
 * Antes a validação era manual, campo a campo (`index.ts:42-56`), e só
 * `provider` e `redirect_uri` eram cobrados: corpo ausente ou não-JSON nem
 * chegava a um 400 — o `await req.json()` lançava e o catch devolvia 500 com a
 * mensagem do erro. O schema cobre os mesmos campos no formato único de 422 e
 * o corpo não-JSON passa a ser 400 `json_invalido`.
 *
 * O que NÃO muda de propósito: o padrão `scope_type: "user"`, e as checagens de
 * `redirect_uri` que dependem do `URL` já parseado (protocolo http(s), http só
 * em localhost) continuam em `index.ts` — elas produzem `redirectParsed`, que é
 * usado depois para montar o diagnóstico do `dry_run`.
 *
 * Mudanças de comportamento declaradas (o que hoje passa em silêncio):
 *  - `scope_type` fora de `user`/`organization` agora é 422 (`valor_nao_aceito`);
 *    antes qualquer valor, inclusive número ou objeto, virava `"user"`.
 *  - `dry_run` não-booleano agora é 422 (`tipo_invalido`); antes era avaliado
 *    por truthiness, então `"nao"` ligava o modo diagnóstico.
 *  - `organization_id` não-texto ou vazio agora é 422; antes `""` caía no RPC
 *    `default_org_for_current_user` como se nada tivesse sido informado.
 * Os três chamadores do front (`EmailAccountsPanel.tsx:118`,
 * `OAuthSandboxPanel.tsx:62`) mandam só `provider`, `redirect_uri`,
 * `scope_type` e `dry_run: true`, todos dentro do contrato.
 *
 * `organization_id` fica como texto não-vazio, e não `uuid()`: o código atual
 * não checa formato, e apertar isso aqui seria um limite novo.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const PROVEDORES = ["gmail", "outlook"] as const;
export const ESCOPOS = ["user", "organization"] as const;

export const CorpoOAuthConnect = z.object({
  provider: z.enum(PROVEDORES),
  redirect_uri: z.string().min(1),
  scope_type: z.enum(ESCOPOS).optional().default("user"),
  organization_id: z.string().min(1).nullish(),
  dry_run: z.boolean().optional(),
});

export type CorpoOAuthConnect = z.infer<typeof CorpoOAuthConnect>;
