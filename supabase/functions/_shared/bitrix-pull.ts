// ============================================================================
// _shared/bitrix-pull.ts
// Sentido inverso do `oracle-push-bitrix`: traz do CRM o que a equipe mudou la
// (estagio do card, nome do contato) para dentro do app.
//
// Por que so esses dois campos: o app e dono do contato (e-mail, telefone,
// cargo vem da Lusha). Se o pull sobrescrevesse tudo, um sync apagaria o que o
// enriquecimento trouxe. O que a equipe muda a mao no Bitrix e o ESTAGIO do
// negocio e, as vezes, o nome. O resto fica de fora de proposito.
//
// O pareamento nao e chute: `lusha_contacts.bitrix_contact_id` e
// `lusha_contacts.bitrix_card_id` ja sao gravados pelo push. Sem id nao ha
// pull — e isso que impede criar/duplicar registro.
// ============================================================================

import { BITRIX_ENTITY_TYPE_ID, callBitrix } from "./bitrix-client.ts";

export interface ItemBitrix {
  id?: number | string;
  stageId?: string;
  title?: string;
}

export interface ContatoBitrix {
  ID?: number | string;
  NAME?: string;
  LAST_NAME?: string;
}

/** Junta os dois nomes que o Bitrix guarda separados. */
export function nomeCompleto(
  c: ContatoBitrix | null | undefined,
): string | null {
  if (!c) return null;
  const nome = `${c.NAME ?? ""} ${c.LAST_NAME ?? ""}`
    .trim()
    .replace(/\s+/g, " ");
  return nome.length > 1 ? nome : null;
}

/** Le um card do SPA pelo id. Devolve null quando o card nao existe mais. */
export async function lerCard(cardId: string): Promise<ItemBitrix | null> {
  const bruto = await callBitrix<{ item?: ItemBitrix }>(
    "crm.item.get",
    { id: Number(cardId) },
    { entityTypeId: BITRIX_ENTITY_TYPE_ID },
  );
  const item = bruto?.item ?? null;
  if (!item || !item.id) return null;
  return item;
}

/** Le o contato pelo id. Devolve null quando nao existe mais. */
export async function lerContato(
  contactId: string,
): Promise<ContatoBitrix | null> {
  const bruto = await callBitrix<{ item?: ContatoBitrix } | ContatoBitrix>(
    "crm.contact.get",
    { id: Number(contactId) },
  );
  // O metodo devolve o contato direto (`{ID: ...}`), nao envelopado em `item`.
  const c =
    (bruto as { item?: ContatoBitrix })?.item ?? (bruto as ContatoBitrix);
  return c && c.ID ? c : null;
}

export interface ContatoDoApp {
  id: string;
  bitrix_contact_id: string | null;
  bitrix_card_id: string | null;
}

export interface Mudanca {
  contact_id: string;
  bitrix_card_id: string | null;
  stage_id?: string;
  full_name?: string;
}

/**
 * Compara o que esta no app com o que esta no Bitrix e devolve so o que
 * mudou. Funcao pura: nao chama a rede, recebe os "leitores" injetados — e o
 * que permite testar sem CRM.
 */
export async function calcularMudancas(
  contatos: ContatoDoApp[],
  appAtual: Map<
    string,
    { stage_id?: string | null; full_name?: string | null }
  >,
  lerCardFn: (id: string) => Promise<ItemBitrix | null>,
  lerContatoFn: (id: string) => Promise<ContatoBitrix | null>,
): Promise<{ mudancas: Mudanca[]; sumiram: string[]; erros: string[] }> {
  const mudancas: Mudanca[] = [];
  const sumiram: string[] = [];
  const erros: string[] = [];

  for (const c of contatos) {
    const atual = appAtual.get(c.id) ?? {};

    if (c.bitrix_card_id) {
      try {
        const card = await lerCardFn(c.bitrix_card_id);
        if (!card) {
          // Card apagado no CRM: avisa, mas NADA e apagado aqui. Apagar do app
          // por causa do CRM e decisao de negocio, nao de sincronizacao.
          sumiram.push(c.id);
        } else {
          const stageId = card.stageId ?? null;
          if (stageId && stageId !== (atual.stage_id ?? null)) {
            mudancas.push({
              contact_id: c.id,
              bitrix_card_id: c.bitrix_card_id,
              stage_id: stageId,
            });
          }
        }
      } catch (e) {
        erros.push(`${c.id}: card ${(e as Error).message}`);
      }
    }

    if (c.bitrix_contact_id) {
      try {
        const contato = await lerContatoFn(c.bitrix_contact_id);
        if (!contato) {
          sumiram.push(c.id);
        } else {
          const nome = nomeCompleto(contato);
          if (nome && nome !== (atual.full_name ?? null)) {
            mudancas.push({
              contact_id: c.id,
              bitrix_card_id: c.bitrix_card_id,
              full_name: nome,
            });
          }
        }
      } catch (e) {
        erros.push(`${c.id}: contato ${(e as Error).message}`);
      }
    }
  }

  return { mudancas, sumiram, erros };
}

/**
 * Aplica as mudancas no app. Devolve quantas linhas cada campo tocou.
 *
 * So campos explicitamente presentes sao gravados: um card sem mudanca de
 * estagio nao sobrescreve o status, e um contato sem nome valido nao apaga o
 * nome que ja estava la.
 */
export async function aplicarMudancas(
  mudancas: Mudanca[],
  gravar: (id: string, campos: Record<string, string>) => Promise<void>,
): Promise<{ estagio: number; nome: number; falhas: string[] }> {
  let estagio = 0,
    nome = 0;
  const falhas: string[] = [];

  for (const m of mudancas) {
    const campos: Record<string, string> = {};
    if (m.stage_id) campos.bitrix_stage_id = m.stage_id;
    if (m.full_name) campos.full_name = m.full_name;
    if (Object.keys(campos).length === 0) continue;

    try {
      await gravar(m.contact_id, campos);
      if (campos.bitrix_stage_id) estagio++;
      if (campos.full_name) nome++;
    } catch (e) {
      falhas.push(`${m.contact_id}: ${(e as Error).message}`);
    }
  }

  return { estagio, nome, falhas };
}
