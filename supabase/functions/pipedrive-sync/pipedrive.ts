// Transporte do Pipedrive: busca de organizacao e upsert.
//
// O Pipedrive aceita `api_token` na query string em vez de cabeçalho. Isso é
// intencional: o token vai por query porque é o modo que a API aceita para
// chamada de servidor; o valor nunca é gravado em log nem devolvido ao
// navegador por esta função.

import {
  dominioDaEmpresa,
  semIndefinidos,
  textoOuVazio,
} from "../_shared/crm-empresa.ts";
import type { EmpresaParaCrm } from "../_shared/crm-empresa.ts";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";

const API = "https://api.pipedrive.com/v1";

export function comToken(url: string, token: string): string {
  const u = new URL(url);
  u.searchParams.set("api_token", token);
  return u.toString();
}

/** Campos da organizacao no Pipedrive. */
export function corpoDaOrganizacao(
  empresa: EmpresaParaCrm,
): Record<string, unknown> {
  const dominio = dominioDaEmpresa(empresa);
  // O Pipedrive não tem campo de site em organização: o domínio só serve de
  // chave de busca, não vai no corpo.
  return semIndefinidos({
    name: textoOuVazio(empresa.name),
    address: textoOuVazio(empresa.location),
    active_flag: true,
  });
}

/**
 * Pipedrive não tem campo de site em organizações, então a chave natural é o
 * nome normalizado. O domain só entra como desempate no texto pesquisado.
 */
export async function acharOrganizacao(
  token: string,
  nome: string,
  dominio: string | null,
): Promise<number | null> {
  const termo = textoOuVazio(nome) ?? dominio ?? "";
  if (!termo) return null;
  const url = comToken(
    `${API}/organizations/search?term=${encodeURIComponent(termo)}&fields=name&exact_match=true&limit=1`,
    token,
  );
  const res = await fetchComPrazo(url, {}, { prazoMs: PRAZOS_MS.oauth });
  if (!res.ok) {
    throw new Error(
      `pesquisa Pipedrive falhou (${res.status}): ${(await res.text()).slice(0, 200)}`,
    );
  }
  const dados = (await res.json()) as {
    data?: { items?: Array<{ item?: { id?: number; name?: string } }> };
  };
  const item = dados.data?.items?.[0]?.item;
  if (!item?.id) return null;
  // `exact_match=true` já filtra, mas confere maiúscula/minúscula por segurança.
  if (textoOuVazio(item.name)?.toLowerCase() !== termo.toLowerCase())
    return null;
  return item.id;
}

// --- Pull (bidirecional, gap G6 / R3.6) ------------------------------------
// Ate aqui o Pipedrive era mao unica (LUX -> Pipedrive). O pull le o que o time
// mudou *la* desde `last_synced_at` e atualiza a empresa no LUX. Casar pelo
// `pipedrive_id` e o unico vinculo confiavel -- empresa local sem esse id veio
// do LUX (ou e nova) e sera empurrada no proximo push, nunca pisada por um
// homonimo. O Pipedrive pagina por cursor (`additional_data.next_cursor`).

interface OrganizacaoMudada {
  id: number;
  name?: string;
  address?: string | null;
  owner_id?: number | null;
  active_flag?: boolean;
}

/**
 * `GET /organizations/collection` com `since` lista so as organizacoes que
 * mudaram desde a data, ja paginando por cursor. E o unico caminho que o
 * Pipedrive oferece para "alterado depois de": o filtro de /organizations nao
 * tem campo de data, e a busca por termo nao filtra por data.
 */
export async function organizacoesAlteradas(
  token: string,
  desdeIso: string,
): Promise<OrganizacaoMudada[]> {
  const saida: OrganizacaoMudada[] = [];
  let cursor: string | null = null;
  do {
    const url = new URL(`${API}/organizations/collection`);
    url.searchParams.set("since", desdeIso);
    url.searchParams.set("sort", "id");
    url.searchParams.set("limit", "500");
    if (cursor) url.searchParams.set("cursor", cursor);
    const res = await fetchComPrazo(
      comToken(url.toString(), token),
      {},
      {
        prazoMs: PRAZOS_MS.oauth,
      },
    );
    if (!res.ok) {
      throw new Error(
        `leitura de organizacoes falhou (${res.status}): ${(await res.text()).slice(0, 200)}`,
      );
    }
    const dados = (await res.json()) as {
      data?: OrganizacaoMudada[] | null;
      additional_data?: { next_cursor?: string | null };
    };
    for (const org of dados.data ?? []) saida.push(org);
    cursor = dados.additional_data?.next_cursor ?? null;
  } while (cursor);
  return saida;
}

export interface ResultadoOrganizacao {
  id_externo: string;
  acao: "criada" | "atualizada";
}

/**
 * `idExterno` e o `companies.pipedrive_id` ja gravado: quando existe, e ele o
 * alvo -- nome e site podem ter mudado do lado de la, e a busca por nome
 * erraria o alvo (ou criaria duplicata). Sem ele, cai na busca por nome.
 */
export async function gravarOrganizacao(
  token: string,
  empresa: EmpresaParaCrm,
  idExterno?: string | null,
): Promise<ResultadoOrganizacao> {
  const nome = textoOuVazio(empresa.name);
  if (!nome) throw new Error("empresa sem nome nao pode ir para o Pipedrive");
  const corpo = corpoDaOrganizacao(empresa);
  const jaLigado = textoOuVazio(idExterno);
  const existente =
    jaLigado && /^\d+$/.test(jaLigado)
      ? Number(jaLigado)
      : await acharOrganizacao(token, nome, dominioDaEmpresa(empresa));

  if (existente) {
    const res = await fetchComPrazo(
      comToken(`${API}/organizations/${existente}`, token),
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      },
      { prazoMs: PRAZOS_MS.oauth },
    );
    if (!res.ok) {
      throw new Error(
        `atualizacao falhou (${res.status}): ${(await res.text()).slice(0, 200)}`,
      );
    }
    return { id_externo: String(existente), acao: "atualizada" };
  }

  const res = await fetchComPrazo(
    comToken(`${API}/organizations`, token),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...corpo, name: nome }),
    },
    { prazoMs: PRAZOS_MS.oauth },
  );
  const dados = (await res.json().catch(() => ({}))) as {
    data?: { id?: number };
    error?: string;
    error_info?: string;
  };
  if (!res.ok || !dados.data?.id) {
    throw new Error(
      `criacao falhou (${res.status}): ${dados.error_info ?? dados.error ?? "sem detalhe"}`,
    );
  }
  return { id_externo: String(dados.data.id), acao: "criada" };
}
