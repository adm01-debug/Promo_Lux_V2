/**
 * Contrato de entrada do `email-oauth-callback`.
 *
 * Antes a validação era inline (`index.ts:22-24`): `if (!code || !redirect_uri)`
 * cobria só "veio vazio", `provider` tinha teste próprio e qualquer campo com
 * tipo errado passava — número em `code` ia direto para o `URLSearchParams` do
 * token exchange do Google/Microsoft, e corpo `null` estourava na
 * desestruturação e saía como 500 com a mensagem crua do runtime.
 *
 * O schema não acrescenta restrição que o código não tinha: `redirect_uri`
 * continua sem allowlist de domínio (isso é decisão de segurança separada, não
 * de contrato de entrada) e `state` continua texto livre — as partes
 * `userId`/`nonce` seguem checadas em `index.ts:27-32`, porque a comparação é
 * com o usuário do JWT e com a linha de `oauth_state_nonces`.
 *
 * Mudança de comportamento declarada: campo com tipo errado e `provider` fora
 * do par agora são 422 (`tipo_invalido` / `valor_nao_aceito`) em vez de 400 com
 * texto próprio; corpo `null` vira 422 em vez de 500.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Provedores aceitos. Gravados em `email_accounts.provider`. */
export const PROVIDERS = ["gmail", "outlook"] as const;

export const CorpoCallbackOAuth = z.object({
  /** Authorization code repassado ao provedor no token exchange. */
  code: z.string().min(1),
  /** URL enviada no form do token exchange, como o provedor exige. */
  redirect_uri: z.string().min(1),
  provider: z.enum(PROVIDERS),
  /** `userId.scopeType.orgId.nonce`; só `[0]` e `[3]` são lidos. */
  state: z.string().min(1),
});

export type CorpoCallbackOAuth = z.infer<typeof CorpoCallbackOAuth>;
