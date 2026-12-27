/**
 * Contrato de entrada do `campaign-enqueue-recipients`.
 *
 * Antes a validação era um `try/catch` mudo em volta de `req.json()` com um
 * teste de regex: corpo não-JSON, campo ausente, tipo errado e id malformado
 * caíam todos no mesmo 400 `{ ok: false, error: "campaign_id_required" }`, que
 * mentia nos três últimos casos. O schema separa os casos e diz qual campo
 * reprovou, no formato único de 422.
 *
 * O regex é o MESMO de antes (`/^[0-9a-f-]{36}$/i`), de propósito: ele não é
 * UUID canônico (36 hifens passam), mas apertar isso aqui recusaria id que o
 * chamador manda hoje. Trocar por `.uuid()` é decisão à parte.
 *
 * Mudança de comportamento declarada: campo ausente, vazio, com tipo errado ou
 * fora do formato agora é 422 (antes 400 `campaign_id_required`), e corpo que
 * não é JSON é 400 `json_invalido` (antes também `campaign_id_required`). O
 * único chamador é `src/components/lux/campaigns/CampaignRecipientsDrawer.tsx`,
 * que sempre manda o id da campanha aberta na tela.
 */

import { z } from "https://esm.sh/zod@3.23.8";

/** Mesmo formato frouxo que o `index.ts` aplicava antes do schema. */
export const UUID = /^[0-9a-f-]{36}$/i;

export const CorpoEnfileirarDestinatarios = z.object({
  // `.min(1)` antes do formato nao muda o que passa (quem casa o regex tem 36
  // caracteres): serve para texto vazio reprovar como `valor_vazio` em vez de
  // `formato_invalido`.
  campaign_id: z.string().min(1).regex(UUID),
});

export type CorpoEnfileirarDestinatarios = z.infer<
  typeof CorpoEnfileirarDestinatarios
>;
