/**
 * Contrato de entrada da ação `invite-org` do `campaign-dispatch`.
 *
 * Antes os três campos do convite eram conferidos à mão
 * (`typeof` + regex em `enviarConvitePorEmail`) e qualquer combinação de falha
 * saía como um 400 `{ ok: false, error: "invalid_payload" }` só — quem integra
 * não sabia se faltou o token, se o e-mail estava torto ou se a URL não era
 * https. O schema mantém exatamente as mesmas regras (trim no token e na URL,
 * trim+minúsculas no e-mail, mesmos regex) e passa a dizer, campo a campo, o
 * que reprovou, no formato único de 422.
 *
 * O `campaign_id` do fluxo de disparo NÃO entra aqui de propósito: ele é lido
 * no corpo do handler (`index.ts`) e, quando não casa o formato, é **descartado
 * em silêncio** — para o cron isso significa "processar todas as campanhas
 * ativas", e para o usuário vira 403 `forbidden_bulk_dispatch`. Transformar
 * esse descarte em 422 mudaria o contrato do disparo, não só o do convite.
 *
 * Mudança de comportamento declarada: payload de convite inválido agora é 422
 * com a lista de campos em vez de 400 `invalid_payload`. O único chamador é
 * `src/components/lux/OrganizationsView.tsx:243`, que manda sempre os três
 * campos preenchidos.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Mesmos formatos aceitos antes do schema (`index.ts`). */
export const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const URL_HTTPS = /^https:\/\/.+/i;

export const CorpoConviteOrg = z.object({
  invite_token: z.string().trim().min(1),
  email: z.string().trim().toLowerCase().regex(EMAIL),
  invite_url: z.string().trim().regex(URL_HTTPS),
});

export type CorpoConviteOrg = z.infer<typeof CorpoConviteOrg>;
