// Transporte do Salesforce: token OAuth por refresh e upsert de conta.
// Separado do `index.ts` para poder ser testado sem banco nem rede.

import {
  dominioDaEmpresa,
  inteiroOuVazio,
  semIndefinidos,
  textoOuVazio,
} from "../_shared/crm-empresa.ts";
import type { EmpresaParaCrm } from "../_shared/crm-empresa.ts";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";

/** Configuração guardada em `org_integrations.config` (provider = salesforce). */
export interface ConfigSalesforce {
  instance_url: string;
  client_id?: string;
  client_secret?: string;
  refresh_token?: string;
  /** Token colado à mão (curl do "Get Access Token" do Salesforce). */
  access_token?: string;
}

export interface Tokens {
  access_token: string;
  instance_url: string;
  /** Só volta junto com o refresh; serve para gravar de volta. */
  refresh_token?: string;
}

/**
 * O Salesforce aceita token colado à mão para teste, mas ele expira em horas.
 * Com `refresh_token` + credenciais do Connected App o token é renovado a cada
 * sincronização, que é o modo que funciona sem alguém olhando.
 */
export async function obterToken(config: ConfigSalesforce): Promise<Tokens> {
  const instance = (config.instance_url ?? "").trim().replace(/\/+$/, "");
  if (!instance) throw new Error("instance_url do Salesforce nao configurada");

  const manual = textoOuVazio(config.access_token);
  if (!config.refresh_token || !config.client_id) {
    if (!manual) {
      throw new Error(
        "configure refresh_token + client_id (Connected App) ou cole um access_token",
      );
    }
    return { access_token: manual, instance_url: instance };
  }

  const corpo = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: config.client_id,
    refresh_token: config.refresh_token,
  });
  const segredo = textoOuVazio(config.client_secret);
  if (segredo) corpo.set("client_secret", segredo);

  const res = await fetchComPrazo(
    `${instance}/services/oauth2/token`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: corpo.toString(),
    },
    { prazoMs: PRAZOS_MS.oauth },
  );
  const dados = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || typeof dados.access_token !== "string") {
    const motivo =
      textoOuVazio(dados.error_description) ??
      textoOuVazio(dados.error) ??
      `HTTP ${res.status}`;
    // Token colado ainda pode funcionar; o refresh quebrado não impede a tentativa.
    if (manual) return { access_token: manual, instance_url: instance };
    throw new Error(`renovacao do token Salesforce falhou: ${motivo}`);
  }
  return {
    access_token: dados.access_token,
    instance_url: textoOuVazio(dados.instance_url) ?? instance,
    refresh_token: textoOuVazio(dados.refresh_token),
  };
}

/** Campos de conta do Salesforce. `Name` é o único obrigatório. */
export function corpoDaConta(empresa: EmpresaParaCrm): Record<string, unknown> {
  const dominio = dominioDaEmpresa(empresa);
  return semIndefinidos({
    Name: textoOuVazio(empresa.name),
    Website:
      textoOuVazio(empresa.website) ??
      (dominio ? `https://${dominio}` : undefined),
    Phone: textoOuVazio(empresa.phone),
    Industry: textoOuVazio(empresa.sector),
    Description: textoOuVazio(empresa.description),
    NumberOfEmployees: inteiroOuVazio(empresa.employees),
    AnnualRevenue: inteiroOuVazio(empresa.revenue),
    BillingCity: textoOuVazio(empresa.location),
    LinkedIn_URL__c: textoOuVazio(empresa.linkedin_url),
  });
}

const SOQL_ESCAPA = (v: string) =>
  v.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

export interface ResultadoConta {
  id_externo: string;
  acao: "criada" | "atualizada";
}

/**
 * Acha a conta pelo site (campo padrão `Website`), depois pelo nome exato, e
 * faz PATCH; sem conta devolve null para quem chamou criar.
 */
export async function acharConta(
  tokens: Tokens,
  nome: string,
  dominio: string | null,
): Promise<string | null> {
  const alvos: string[] = [];
  if (dominio) alvos.push(`Website LIKE '%${SOQL_ESCAPA(dominio)}%'`);
  alvos.push(`Name = '${SOQL_ESCAPA(nome)}'`);

  const soql = `SELECT Id FROM Account WHERE ${alvos.join(" OR ")} ORDER BY LastModifiedDate DESC LIMIT 1`;
  const res = await fetchComPrazo(
    `${tokens.instance_url}/services/data/v59.0/query?q=${encodeURIComponent(soql)}`,
    { headers: { Authorization: `Bearer ${tokens.access_token}` } },
    { prazoMs: PRAZOS_MS.oauth },
  );
  if (!res.ok) {
    throw new Error(
      `consulta Salesforce falhou (${res.status}): ${(await res.text()).slice(0, 200)}`,
    );
  }
  const dados = (await res.json()) as { records?: Array<{ Id: string }> };
  return dados.records?.[0]?.Id ?? null;
}

/**
 * idExterno e o companies.salesforce_id ja gravado. Quando existe, e o alvo:
 * o nome ou o site podem ter mudado la, e a busca por nome casaria outra conta.
 */
export async function gravarConta(
  tokens: Tokens,
  empresa: EmpresaParaCrm,
  idExterno?: string | null,
): Promise<ResultadoConta> {
  const corpo = corpoDaConta(empresa);
  const nome = textoOuVazio(corpo.Name);
  if (!nome) throw new Error("empresa sem nome nao pode ir para o Salesforce");

  const ligado = textoOuVazio(idExterno);
  const existente =
    ligado ?? (await acharConta(tokens, nome, dominioDaEmpresa(empresa)));
  const cabecalhos = {
    Authorization: `Bearer ${tokens.access_token}`,
    "Content-Type": "application/json",
  };

  if (existente) {
    const res = await fetchComPrazo(
      `${tokens.instance_url}/services/data/v59.0/sobjects/Account/${existente}`,
      { method: "PATCH", headers: cabecalhos, body: JSON.stringify(corpo) },
      { prazoMs: PRAZOS_MS.oauth },
    );
    if (!res.ok && res.status !== 204) {
      throw new Error(
        `atualizacao falhou (${res.status}): ${(await res.text()).slice(0, 200)}`,
      );
    }
    return { id_externo: existente, acao: "atualizada" };
  }

  const res = await fetchComPrazo(
    `${tokens.instance_url}/services/data/v59.0/sobjects/Account`,
    { method: "POST", headers: cabecalhos, body: JSON.stringify(corpo) },
    { prazoMs: PRAZOS_MS.oauth },
  );
  const dados = (await res.json().catch(() => ({}))) as {
    id?: string;
    message?: string;
    errors?: Array<{ message?: string }>;
  };
  if (!res.ok || !dados.id) {
    const motivo =
      dados.errors?.[0]?.message ??
      dados.message ??
      Object.keys(dados).join(",");
    throw new Error(`criacao falhou (${res.status}): ${motivo}`);
  }
  return { id_externo: dados.id, acao: "criada" };
}

// --- Pull (bidirecional, gap G6 / R3.6) ------------------------------------
// Contas alteradas no Salesforce desde `last_synced_at`. O SOQL nao pagina
// sozinho: o Salesforce devolve `done` e o `nextRecordsUrl` do proximo lote, e
// e por ele que se anda. Casar pelo `salesforce_id` e o unico vinculo
// confiavel -- conta local sem esse id veio do LUX (ou e nova) e sera
// empurrada no proximo push.

export interface ContaMudada {
  Id: string;
  Name?: string | null;
  Phone?: string | null;
  Industry?: string | null;
  BillingCity?: string | null;
}

export async function contasAlteradas(
  tokens: Tokens,
  desdeIso: string,
): Promise<ContaMudada[]> {
  // O SOQL aceita `YYYY-MM-DDThh:mm:ssZ`; o `last_synced_at` vem com milissegundos.
  const desde = desdeIso.replace(/\.\d+Z$/, "Z");
  const soql =
    "SELECT Id, Name, Phone, Industry, BillingCity FROM Account WHERE LastModifiedDate > " +
    desde +
    " ORDER BY LastModifiedDate DESC";

  const saida: ContaMudada[] = [];
  let proximaUrl: string | null = null;

  do {
    const alvo =
      proximaUrl ??
      `${tokens.instance_url}/services/data/v59.0/query?q=${encodeURIComponent(
        soql,
      )}`;
    const res = await fetchComPrazo(
      alvo,
      { headers: { Authorization: `Bearer ${tokens.access_token}` } },
      { prazoMs: PRAZOS_MS.oauth },
    );
    if (!res.ok) {
      throw new Error(
        `consulta Salesforce falhou (${res.status}): ${(await res.text()).slice(
          0,
          200,
        )}`,
      );
    }
    const dados = (await res.json()) as {
      done?: boolean;
      nextRecordsUrl?: string;
      records?: ContaMudada[];
    };
    for (const conta of dados.records ?? []) saida.push(conta);
    proximaUrl =
      dados.done === false && dados.nextRecordsUrl
        ? `${tokens.instance_url}${dados.nextRecordsUrl}`
        : null;
  } while (proximaUrl);

  return saida;
}
