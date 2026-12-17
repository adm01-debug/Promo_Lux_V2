/**
 * Contrato da resposta da Lusha V2 Person (A-134).
 *
 * O mapeamento de `data.contacts[contactId]` para o que o front recebe vivia
 * dentro do `serve()` do index.ts, onde nenhum teste alcanca: o unico teste do
 * lusha-reveal lia o codigo-fonte por string. Qualquer mudanca de formato do
 * fornecedor (um `doNotCall` virando `false` em vez de ausente, um contato que
 * volta so' com `error`, um `company` vazio) so' apareceria em producao, depois
 * do credito pago ter sido gasto.
 *
 * Aqui fica so' a transformacao: nenhum IO, nenhum import de Deno, nada que
 * precise de rede. Assim o teste exercita o comportamento de verdade em vez de
 * conferir texto do arquivo.
 *
 * Tudo e' opcional de proposito — a Lusha responde 200 com campo faltando com
 * frequencia, e cada ausencia tem que virar `null` ou lista vazia, nunca
 * `undefined` solto nem excecao.
 */

export interface LushaRevealEmail {
  email?: string;
  type?: string;
}

export interface LushaRevealPhone {
  number?: string;
  type?: string;
  doNotCall?: boolean;
}

export interface LushaRevealPerson {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  jobTitle?: string;
  emailAddresses?: LushaRevealEmail[];
  phoneNumbers?: LushaRevealPhone[];
  company?: { name?: string; domain?: string; website?: string };
  socialLinks?: { linkedin?: string };
}

export interface LushaRevealEntry {
  data?: LushaRevealPerson;
  error?: { message?: string; code?: string };
}

export interface LushaRevealResponse {
  requestId?: string;
  creditsCharged?: number;
  contacts?: Record<string, LushaRevealEntry>;
}

export interface RevealedContact {
  contactId: string;
  error?: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  jobTitle?: string | null;
  emailAddresses?: { email?: string; type: string | null }[];
  phoneNumbers?: { number?: string; type: string | null; doNotCall: boolean | null }[];
  company?: { name: string | null; domain: string | null; website: string | null } | null;
  linkedin?: string | null;
}

/**
 * Converte a resposta da Lusha na lista que o front consome.
 *
 * Contato que volta com `error` entra na lista mesmo assim, so' com o motivo:
 * o front mostra "nao revelado" por contato, e o contador de revelados conta
 * apenas quem nao tem erro.
 */
export function mapearContatosRevelados(data: LushaRevealResponse | null | undefined): RevealedContact[] {
  const revelados: RevealedContact[] = [];
  const contatos = data?.contacts ?? {};

  for (const [contactId, entry] of Object.entries(contatos)) {
    if (entry?.error) {
      revelados.push({
        contactId,
        // Mensagem primeiro, codigo depois: a Lusha manda um ou outro.
        error: entry.error.message || entry.error.code || "reveal_failed",
      });
      continue;
    }

    const person = entry?.data ?? {};
    revelados.push({
      contactId,
      firstName: person.firstName ?? null,
      lastName: person.lastName ?? null,
      // Sem nome completo, monta pelos pedacos; sem pedaco nenhum, null (e nao
      // string vazia, que apareceria como nome em branco na tela).
      fullName:
        person.fullName ??
        (`${person.firstName ?? ""} ${person.lastName ?? ""}`.trim() || null),
      jobTitle: person.jobTitle ?? null,
      emailAddresses: (person.emailAddresses ?? []).map((e) => ({
        email: e.email,
        type: e.type ?? null,
      })),
      phoneNumbers: (person.phoneNumbers ?? []).map((p) => ({
        number: p.number,
        type: p.type ?? null,
        // `doNotCall` ausente nao e' "pode ligar": fica null para a tela nao
        // afirmar o que o fornecedor nao disse.
        doNotCall: p.doNotCall ?? null,
      })),
      company: person.company
        ? {
            name: person.company.name ?? null,
            domain: person.company.domain ?? null,
            website: person.company.website ?? null,
          }
        : null,
      linkedin: person.socialLinks?.linkedin ?? null,
    });
  }

  return revelados;
}

/** Quantos contatos a Lusha revelou de fato (os que vieram sem erro). */
export function totalRevelado(revelados: RevealedContact[]): number {
  return revelados.filter((r) => !r.error).length;
}
