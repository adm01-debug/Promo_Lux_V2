/**
 * Contrato de entrada do `email-oauth-disconnect`.
 *
 * Antes a validação era manual (`index.ts:24-26`): só `account_id` era cobrado
 * (`typeof string` e truthy) e corpo ausente ou não-JSON nem chegava a um 400 —
 * o `await req.json()` lançava e o catch devolvia 500 com a mensagem do erro.
 * O schema cobra o mesmo campo no formato único de 422 e o corpo não-JSON passa
 * a ser 400 `json_invalido`.
 *
 * O padrão de `revoke` é preservado: ausente continua valendo `true`, como na
 * desestruturação com valor padrão que havia em `index.ts:23`.
 *
 * Mudança de comportamento declarada: `revoke` não-booleano (inclusive `null`)
 * agora é 422 (`tipo_invalido`); antes era avaliado por truthiness, então
 * `null` desconectava a conta sem tentar revogar o token no provedor. O único
 * chamador é `src/components/lux/integrations/DisconnectAccountDialog.tsx:54`,
 * que manda sempre um booleano.
 *
 * `account_id` fica como texto não-vazio, e não `uuid()`: o código atual não
 * checa formato (valor fora do padrão volta como 404 do PostgREST), e apertar
 * isso aqui seria um limite novo.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoOAuthDisconnect = z.object({
  account_id: z.string().min(1),
  revoke: z.boolean().optional().default(true),
});

export type CorpoOAuthDisconnect = z.infer<typeof CorpoOAuthDisconnect>;
