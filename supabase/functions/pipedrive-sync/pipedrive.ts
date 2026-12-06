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

export interface ResultadoOrganizacao {
  id_externo: string;
  acao: "criada" | "atualizada";
}

export async function gravarOrganizacao(
  token: string,
  empresa: EmpresaParaCrm,
): Promise<ResultadoOrganizacao> {
  const nome = textoOuVazio(empresa.name);
  if (!nome) throw new Error("empresa sem nome nao pode ir para o Pipedrive");
  const corpo = corpoDaOrganizacao(empresa);
  const existente = await acharOrganizacao(
    token,
    nome,
    dominioDaEmpresa(empresa),
  );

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
