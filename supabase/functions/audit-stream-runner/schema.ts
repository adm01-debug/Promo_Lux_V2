/**
 * Contrato de entrada do `audit-stream-runner`.
 *
 * Antes não havia schema nenhum: `req.json().catch(() => ({}))`
 * (`index.ts:188`) engolia corpo que não era JSON, e as duas leituras eram
 * manuais — `typeof body?.stream_id === "string" ? ... : null` e
 * `body?.dry_run === true` (`index.ts:189-190`). Tipo errado virava
 * silenciosamente "campo ausente": `dry_run: "sim"` virava `false` e, no modo
 * cron, `stream_id: 123` virava varredura de TODOS os streams ativos em vez de
 * entrega de um só.
 *
 * O schema preserva o padrão que o código já aplicava (`dry_run` ausente =
 * `false`) e não acrescenta restrição de formato em `stream_id`: o código nunca
 * exigiu uuid, e quem decide o acesso é a RLS de `audit_log_streams`
 * (`index.ts:222-227`). `stream_id` segue opcional aqui porque é obrigatório só
 * no modo usuário — a recusa continua em `index.ts:214`, onde o modo é conhecido.
 *
 * Mudança de comportamento declarada: corpo não-JSON e campo com tipo errado
 * agora são 400 `json_invalido` / 422 `tipo_invalido` em vez de serem ignorados.
 * `POST` sem corpo continua válido (`corpoVazioComoObjeto`), que é como o cron
 * chama.
 */

import { z } from "https://esm.sh/zod@3.23.8";

export const CorpoRunner = z.object({
  /** Stream a entregar. Ausente no cron = varre os ativos (`index.ts:199-204`). */
  stream_id: z.string().min(1).optional(),
  /** `true` monta a janela e não faz o POST externo (`index.ts:95-97`). */
  dry_run: z.boolean().default(false),
});

export type CorpoRunner = z.infer<typeof CorpoRunner>;
