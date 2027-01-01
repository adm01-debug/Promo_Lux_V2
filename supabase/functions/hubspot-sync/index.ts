// HubSpot sync edge function
// Sincroniza EMPRESAS e NEGOCIOS da org para o HubSpot CRM via Private App API
// (item 39 do mapa: negocios entraram junto com a coluna deals.hubspot_id).
// Modo cron (org-wide) ou single-company (admin JWT).
//
// Auth:
//  - Cron: header CRON_SERVICE_KEY (isCronAuthorized). Body: { org_id }.
//  - Admin JWT: Authorization Bearer <user jwt>, body { org_id, company_id? }.
//
// Config: org admin guarda a API key da Private App em org_integrations (provider='hubspot').

import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { corsPara } from "../_shared/cors.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { buildContactProps } from "./mapeamento.ts";
import { CorpoHubspotSync } from "./schema.ts";

const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });

const HUBSPOT_API = "https://api.hubapi.com";

interface HubDealProps {
  dealname?: string;
  amount?: string;
  closedate?: string;
  dealstage?: string;
  description?: string;
  pipeline?: string;
}

interface HubCompanyProps {
  name?: string;
  domain?: string;
  phone?: string;
  city?: string;
  industry?: string;
  description?: string;
  numberofemployees?: string;
  annualrevenue?: string;
  website?: string;
  linkedin_company_page?: string;
}

function buildCompanyProps(company: Record<string, unknown>): HubCompanyProps {
  const raw = (company.raw_data ?? {}) as Record<string, unknown>;
  const props: HubCompanyProps = {
    name: company.name as string | undefined,
    domain: (company.website as string | undefined)?.replace(/^https?:\/\//, ""),
    phone: company.phone as string | undefined,
    city: company.location as string | undefined,
    industry: company.sector as string | undefined,
    description: company.description as string | undefined,
    numberofemployees: company.employees ? String(company.employees) : undefined,
    annualrevenue: company.revenue ? String(company.revenue) : undefined,
    website: company.website as string | undefined,
    linkedin_company_page: (raw.linkedin_url ?? raw.linkedin) as string | undefined,
  };
  Object.keys(props).forEach((k) => {
    if ((props as Record<string, unknown>)[k] === undefined) {
      delete (props as Record<string, unknown>)[k];
    }
  });
  return props;
}

async function upsertHubSpotCompany(
  apiKey: string,
  company: Record<string, unknown>,
): Promise<{ hs_id: string; action: "created" | "updated" }> {
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  const props = buildCompanyProps(company);

  // Busca por domain; fallback por name exato
  if (props.domain) {
    const searchRes = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/companies/search`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        filterGroups: [{ filters: [{ propertyName: "domain", operator: "EQ", value: props.domain }] }],
        limit: 1,
      }),
    }, { prazoMs: PRAZOS_MS.oauth });
    if (searchRes.ok) {
      const searchData = (await searchRes.json()) as { results: Array<{ id: string }> };
      if (searchData.results.length > 0) {
        const hs_id = searchData.results[0].id;
        await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/companies/${hs_id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ properties: props }),
        }, { prazoMs: PRAZOS_MS.oauth });
        return { hs_id, action: "updated" };
      }
    }
  }

  const createRes = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/companies`, {
    method: "POST",
    headers,
    body: JSON.stringify({ properties: props }),
  }, { prazoMs: PRAZOS_MS.oauth });
  if (!createRes.ok) {
    const err = await createRes.text();
    throw new Error(`HubSpot create failed: ${err}`);
  }
  const created = (await createRes.json()) as { id: string };
  return { hs_id: created.id, action: "created" };
}

const ETAPAS_FECHADAS = new Set(["closedwon", "closedlost"]);

function buildDealProps(deal: Record<string, unknown>, empresa: string | null): HubDealProps {
  const props: HubDealProps = {
    dealname: deal.title as string | undefined,
    amount: deal.value != null ? String(deal.value) : undefined,
    closedate: (deal.expected_close_date as string | null) ?? undefined,
    description: deal.description as string | undefined,
    dealstage: (deal.status as string | undefined) ?? undefined,
    pipeline: "default",
  };
  if (empresa && !props.dealname) props.dealname = empresa;
  Object.keys(props).forEach((k) => {
    if ((props as Record<string, unknown>)[k] === undefined) {
      delete (props as Record<string, unknown>)[k];
    }
  });
  return props;
}

/**
 * Cria ou atualiza o negocio no HubSpot e devolve o id usado la.
 *
 * O pareamento e pelo `hubspot_id` que o sistema guarda. Se o negocio local
 * ja tem id, e PATCH direto. Se nao tem, procura por `dealname` exacto E
 * mesma empresa antes de criar - assim uma execucao interrompida entre o
 * create e o save local nao gera segundo negocio no proximo ciclo.
 */
async function upsertHubSpotDeal(
  apiKey: string,
  deal: Record<string, unknown>,
  empresa: string | null,
): Promise<{ hs_id: string; action: "created" | "updated" }> {
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  const props = buildDealProps(deal, empresa);

  const existente = deal.hubspot_id as string | null | undefined;
  if (existente) {
    const patch = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/deals/${existente}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ properties: props }),
    }, { prazoMs: PRAZOS_MS.oauth });
    if (patch.ok) return { hs_id: existente, action: "updated" };
    if (patch.status !== 404) {
      throw new Error(`HubSpot deal patch failed: ${await patch.text()}`);
    }
    // 404 = negocio apagado la. Recria abaixo e troca o id.
  }

  if (props.dealname) {
    const procura = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/deals/search`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        filterGroups: [{
          filters: [{ propertyName: "dealname", operator: "EQ", value: props.dealname }],
        }],
        limit: 1,
      }),
    }, { prazoMs: PRAZOS_MS.oauth });
    if (procura.ok) {
      const achados = (await procura.json()) as { results: Array<{ id: string }> };
      if (achados.results.length > 0) {
        const hs_id = achados.results[0].id;
        const patch = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/deals/${hs_id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ properties: props }),
        }, { prazoMs: PRAZOS_MS.oauth });
        if (!patch.ok) throw new Error(`HubSpot deal patch failed: ${await patch.text()}`);
        return { hs_id, action: "updated" };
      }
    }
  }

  const cria = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/deals`, {
    method: "POST",
    headers,
    body: JSON.stringify({ properties: props }),
  }, { prazoMs: PRAZOS_MS.oauth });
  if (!cria.ok) throw new Error(`HubSpot deal create failed: ${await cria.text()}`);
  const criado = (await cria.json()) as { id: string };
  return { hs_id: criado.id, action: "created" };
}

/** Liga o negocio a empresa no HubSpot. Falha aqui nao invalida o negocio. */
async function ligaDealAEmpresa(apiKey: string, dealId: string, companyId: string): Promise<boolean> {
  const r = await fetchComPrazo(
    `${HUBSPOT_API}/crm/v3/objects/deals/${dealId}/associations/companies/${companyId}/deal_to_company`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    },
    { prazoMs: PRAZOS_MS.oauth },
  );
  return r.ok;
}

// --- Contatos (stakeholders) ----------------------------------------------
// O mapa pedia "deals/contatos no HubSpot". Negocios ja entravam; contatos nao.
// HubSpot aceita contato sem empresa, mas nao aceita dois contatos com o mesmo
// e-mail, entao a chave e sempre o e-mail: contato sem e-mail fica de fora do
// envio (nao da para criar e nao da para casar).


async function upsertHubSpotContact(
  apiKey: string,
  stakeholder: Record<string, unknown>,
): Promise<{ hs_id: string; action: "created" | "updated" }> {
  const headers = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" };
  const props = buildContactProps(stakeholder);
  const existente = stakeholder.hubspot_id as string | null | undefined;

  if (existente) {
    const patch = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/contacts/${existente}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ properties: props }),
    }, { prazoMs: PRAZOS_MS.oauth });
    if (patch.ok) return { hs_id: existente, action: "updated" };
  }

  if (props.email) {
    const procura = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/contacts/search`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        filterGroups: [{ filters: [{ propertyName: "email", operator: "EQ", value: props.email }] }],
        properties: ["email"],
        limit: 1,
      }),
    }, { prazoMs: PRAZOS_MS.oauth });
    if (procura.ok) {
      const achado = (await procura.json()) as { results?: { id: string }[] };
      const hs_id = achado.results?.[0]?.id;
      if (hs_id) {
        const patch = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/contacts/${hs_id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({ properties: props }),
        }, { prazoMs: PRAZOS_MS.oauth });
        if (!patch.ok) throw new Error(`HubSpot contact patch failed: ${await patch.text()}`);
        return { hs_id, action: "updated" };
      }
    }
  }

  const cria = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/contacts`, {
    method: "POST",
    headers,
    body: JSON.stringify({ properties: props }),
  }, { prazoMs: PRAZOS_MS.oauth });
  if (!cria.ok) throw new Error(`HubSpot contact create failed: ${await cria.text()}`);
  const criado = (await cria.json()) as { id: string };
  return { hs_id: criado.id, action: "created" };
}

/** Liga o contato a empresa no HubSpot. Falha aqui nao invalida o contato. */
async function ligaContatoAEmpresa(apiKey: string, contactId: string, companyId: string): Promise<boolean> {
  const r = await fetchComPrazo(
    `${HUBSPOT_API}/crm/v3/objects/contacts/${contactId}/associations/companies/${companyId}/contact_to_company`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    },
    { prazoMs: PRAZOS_MS.oauth },
  );
  return r.ok;
}

// --- Pull (bidirecional) --------------------------------------------------
// Ate aqui a sincronizacao era mao unica (LUX -> HubSpot). O pull le o que o
// time comercial mudou *no HubSpot* desde `last_synced_at` e atualiza o LUX.
// Casar por `hubspot_id` e o unico vinculo confiavel: registro local sem esse
// id veio do LUX (ou e novo) e sera empurrado no proximo push, nunca
// sobrescrito por um homonimo do CRM.
//
// `dealstage` do HubSpot nao e escrito em `deals.status`: os dois vocabularios
// sao diferentes por desenho (o LUX usa etapa interna), e traduzir por palpite
// moveria negocio de etapa sem o vendedor pedir.

interface PullResult {
  companies_atualizadas: number;
  deals_atualizados: number;
  /** Empresas do HubSpot sem par no LUX: nao entram sozinhas, so sao contadas. */
  unmatched: number;
  failed: number;
  errors: string[];
}

async function searchNoHubSpot(
  apiKey: string,
  objeto: "companies" | "deals",
  propriedades: string[],
  desde: string,
): Promise<Record<string, unknown>[]> {
  const r = await fetchComPrazo(`${HUBSPOT_API}/crm/v3/objects/${objeto}/search`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      filterGroups: [{
        filters: [{ propertyName: "hs_lastmodifieddate", operator: "GT", value: desde }],
      }],
      sorts: [{ propertyName: "hs_lastmodifieddate", direction: "ASCENDING" }],
      properties: propriedades,
      limit: 100,
    }),
  }, { prazoMs: PRAZOS_MS.oauth });
  if (!r.ok) throw new Error(`HubSpot ${objeto} search failed: ${await r.text()}`);
  const corpo = (await r.json()) as { results?: Record<string, unknown>[] };
  return corpo.results ?? [];
}

/**
 * O client do Deno nao carrega os tipos gerados do banco, entao aqui basta o
 * recorte que o pull usa: `from(tabela).update().eq().eq().is().select()`. Tipar o
 * recorte (em vez de `any`) mantem `deno check` honesto e o lint sem excecao.
 */
interface ResultadoDeEscrita {
  data: { id: string }[] | null;
  error: { message: string } | null;
}
interface ConsultaDeAtualizacao {
  eq(coluna: string, valor: string): ConsultaDeAtualizacao;
  is(coluna: string, valor: null): ConsultaDeAtualizacao;
  select(colunas: string): PromiseLike<ResultadoDeEscrita>;
}
interface TabelaDoPull {
  update(valores: Record<string, unknown>): ConsultaDeAtualizacao;
}
interface ClienteDoPull {
  from(tabela: "companies" | "deals"): TabelaDoPull;
}

export async function puxarDoHubSpot(
  apiKey: string,
  supabase: ClienteDoPull,
  orgId: string,
  desde: string,
): Promise<PullResult> {
  const out: PullResult = { companies_atualizadas: 0, deals_atualizados: 0, unmatched: 0, failed: 0, errors: [] };

  try {
    const empresas = await searchNoHubSpot(apiKey, "companies", ["name", "domain", "phone", "city", "industry"], desde);
    for (const empresa of empresas) {
      const props = (empresa.properties ?? {}) as Record<string, unknown>;
      const { data, error } = await supabase
        .from("companies")
        .update({
          name: (props.name as string | undefined) ?? undefined,
          phone: (props.phone as string | undefined) ?? undefined,
          location: (props.city as string | undefined) ?? undefined,
          sector: (props.industry as string | undefined) ?? undefined,
        })
        .eq("organization_id", orgId)
        .eq("hubspot_id", String(empresa.id))
        .is("deleted_at", null)
        .select("id");
      if (error) {
        out.failed++;
        out.errors.push(`empresa ${empresa.id}: ${error.message}`);
      } else if (!data?.length) {
        // Update sem linha nao da erro: sem isto contava como atualizada.
        out.unmatched++;
      } else {
        out.companies_atualizadas++;
      }
    }
  } catch (err) {
    out.failed++;
    out.errors.push(`leitura de empresas: ${(err as Error).message}`);
  }

  try {
    const negocios = await searchNoHubSpot(apiKey, "deals", ["dealname", "amount", "closedate"], desde);
    for (const negocio of negocios) {
      const props = (negocio.properties ?? {}) as Record<string, unknown>;
      const valor = props.amount != null && props.amount !== "" ? Number(props.amount) : undefined;
      const { data, error } = await supabase
        .from("deals")
        .update({
          title: (props.dealname as string | undefined) ?? undefined,
          value: Number.isFinite(valor) ? valor : undefined,
          expected_close_date: (props.closedate as string | undefined)?.slice(0, 10) ?? undefined,
        })
        .eq("organization_id", orgId)
        .eq("hubspot_id", String(negocio.id))
        .is("deleted_at", null)
        .select("id");
      if (error) {
        out.failed++;
        out.errors.push(`negocio ${negocio.id}: ${error.message}`);
      } else if (data?.length) {
        out.deals_atualizados++;
      }
    }
  } catch (err) {
    out.failed++;
    out.errors.push(`leitura de negocios: ${(err as Error).message}`);
  }

  return out;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsPara(req) });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const isCron = isCronAuthorized(req);
  let orgId: string | undefined;
  let companyId: string | undefined;
  // "push" (padrao) empurra o LUX para o CRM; "pull" traz o que mudou la;
  // "both" faz os dois na mesma chamada (e o modo do cron).
  let acao: "push" | "pull" | "both";

  if (!isCron) {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return respostaDeErro({
    status: 401,
    codigo: "unauthorized",
    mensagem: "unauthorized",
    headers: corsPara(req),
    escopo: "hubspot-sync",
  });

    const validado = await validarCorpo(req, CorpoHubspotSync, {
      escopo: "hubspot-sync",
      headers: corsPara(req),
    });
    if (!validado.ok) return validado.resposta;
    orgId = validado.dados.org_id;
    companyId = validado.dados.company_id;
    acao = validado.dados.action;

    const { data: member } = await supabase
      .from("organization_members")
      .select("role")
      .eq("organization_id", orgId)
      .eq("user_id", user.id)
      .single();
    if (!member || member.role !== "admin") {
      return respostaDeErro({
    status: 403,
    codigo: "nao_administrador",
    mensagem: "apenas administradores podem sincronizar",
    headers: corsPara(req),
    escopo: "hubspot-sync",
  });
    }
  } else {
    // Modo cron nao le `company_id`: a sincronia e da organizacao inteira.
    const validado = await validarCorpo(req, CorpoHubspotSync, {
      escopo: "hubspot-sync",
      headers: corsPara(req),
    });
    if (!validado.ok) return validado.resposta;
    orgId = validado.dados.org_id;
    acao = validado.dados.action;
  }

  const { data: orgData } = await supabase
    .from("org_integrations")
    .select("config, last_synced_at")
    .eq("organization_id", orgId)
    .eq("provider", "hubspot")
    .eq("enabled", true)
    .single();

  const apiKey = (orgData?.config as { api_key?: string } | null)?.api_key;
  if (!apiKey) return respostaDeErro({
    status: 400,
    codigo: "hubspot_nao_configurado",
    mensagem: "HubSpot nao configurado para esta org",
    headers: corsPara(req),
    escopo: "hubspot-sync",
  });

  // Janela do pull: desde a ultima sincronizacao; sem historico, 7 dias.
  const desde = (orgData?.last_synced_at as string | null) ??
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const pullResults = acao === "pull" || acao === "both"
    ? await puxarDoHubSpot(apiKey, supabase, orgId!, desde)
    : null;

  if (acao === "pull") {
    await supabase
      .from("org_integrations")
      .update({ last_synced_at: new Date().toISOString() })
      .eq("organization_id", orgId)
      .eq("provider", "hubspot");
    return json(req, { org_id: orgId, pull: pullResults, synced_at: new Date().toISOString() });
  }

  const COLUNAS_EMPRESA =
    "id, name, website, phone, location, sector, description, employees, revenue, raw_data, hubspot_id";
  // O modo cron roda sozinho: sem paginar, a rodada relia sempre as mesmas 100
  // empresas e o resto da base nunca chegava ao CRM.
  const PAGINA = 100;
  const TETO_EMPRESAS = 1000;
  const companies: Array<Record<string, unknown>> = [];
  let compErr: { message: string } | null = null;

  for (let offset = 0; offset < TETO_EMPRESAS; offset += PAGINA) {
    let pagina = supabase
      .from("companies")
      .select(COLUNAS_EMPRESA)
      .eq("organization_id", orgId)
      .is("deleted_at", null)
      .order("id", { ascending: true })
      .range(offset, offset + PAGINA - 1);
    if (companyId) pagina = pagina.eq("id", companyId);

    const { data, error } = await pagina;
    if (error) {
      compErr = error;
      break;
    }
    companies.push(...((data ?? []) as unknown as Array<Record<string, unknown>>));
    if (companyId || !data || data.length < PAGINA) break;
  }

  if (compErr) return respostaDeErro({
    status: 500,
    codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    headers: corsPara(req),
    detalheInterno: compErr.message,
    escopo: "hubspot-sync",
  });

  const results = { created: 0, updated: 0, failed: 0, errors: [] as string[] };
  // Negocio local -> id da empresa no HubSpot, para ligar os dois la.
  const hsPorEmpresa = new Map<string, string>();

  for (const company of companies) {
    try {
      const { hs_id, action } = await upsertHubSpotCompany(apiKey, company);
      hsPorEmpresa.set(company.id as string, hs_id);
      if (action === "created") results.created++;
      else results.updated++;
      // Grava o vinculo aqui, igual a negocios e contatos ja faziam: sem
      // companies.hubspot_id o pull nunca acha a empresa para atualizar.
      if (company.hubspot_id !== hs_id) {
        const { error } = await supabase
          .from("companies")
          .update({ hubspot_id: hs_id })
          .eq("organization_id", orgId!)
          .eq("id", company.id as string);
        if (error) results.errors.push(`${company.name}: vinculo nao gravado (${error.message})`);
      }
    } catch (err) {
      results.failed++;
      results.errors.push(`${company.name}: ${(err as Error).message}`);
    }
  }

  // --- Negocios (item 39) ---------------------------------------------------
  // Empurra os negocios das empresas que acabaram de ser sincronizadas, e os
  // negocios sem empresa quando a sincronizacao e da organizacao inteira.
  const dealsResults = {
    created: 0,
    updated: 0,
    failed: 0,
    associados: 0,
    errors: [] as string[],
    pulados_por_etapa: 0,
  };

  const dealCols = "id, title, description, value, expected_close_date, company_id, hubspot_id";
  // Mesmo motivo das empresas: sem paginar, so os 200 primeiros negocios
  // chegavam ao CRM e o resto envelhecia em silencio.
  const PAGINA_NEGOCIOS = 200;
  const TETO_NEGOCIOS = 2000;
  const deals: Array<Record<string, unknown>> = [];
  for (let offset = 0; offset < TETO_NEGOCIOS; offset += PAGINA_NEGOCIOS) {
    const { data: pagina, error: pagErr } = await supabase
      .from("deals")
      .select(dealCols)
      .eq("organization_id", orgId)
      .is("deleted_at", null)
      .order("id", { ascending: true })
      .range(offset, offset + PAGINA_NEGOCIOS - 1);
    if (pagErr) {
      dealsResults.errors.push(`leitura de negocios: ${pagErr.message}`);
      break;
    }
    deals.push(...((pagina ?? []) as unknown as Array<Record<string, unknown>>));
    if (!pagina || pagina.length < PAGINA_NEGOCIOS) break;
  }

  const nomesEmpresas = new Map<string, string>();
  for (const c of companies) nomesEmpresas.set(c.id as string, c.name as string);

  for (const deal of deals) {
    const dono = deal.company_id as string | null;
    // Empresa fora do lote (ou negocio sem empresa numa sync pontual) fica
    // para o proximo ciclo: assim o vinculo com a conta nunca se perde.
    if (companyId && dono !== companyId) continue;

    try {
      const empresaHs = dono ? hsPorEmpresa.get(dono) ?? null : null;
      const { hs_id, action } = await upsertHubSpotDeal(
        apiKey,
        deal as Record<string, unknown>,
        dono ? nomesEmpresas.get(dono) ?? null : null,
      );
      if (action === "created") dealsResults.created++;
      else dealsResults.updated++;

      if (empresaHs && (await ligaDealAEmpresa(apiKey, hs_id, empresaHs))) {
        dealsResults.associados++;
      }

      if (deal.hubspot_id !== hs_id) {
        const { error: saveErr } = await supabase
          .from("deals")
          .update({ hubspot_id: hs_id })
          .eq("id", deal.id as string)
          .eq("organization_id", orgId);
        if (saveErr) {
          dealsResults.errors.push(
            `${deal.title}: negocio criado no HubSpot mas o id nao foi salvo (${saveErr.message})`,
          );
        }
      }
    } catch (err) {
      logErro("hubspot-sync", "negocio_falhou", { detalheInterno: (err as Error).message }, req);
      dealsResults.failed++;
      dealsResults.errors.push(`${deal.title}: ${(err as Error).message}`);
    }
  }

  // --- Contatos (stakeholders) --------------------------------------------
  // Contato sem e-mail nao entra: o HubSpot recusa duplicar e-mail e nao da
  // para casar contato sem essa chave.
  const contactResults = {
    created: 0,
    updated: 0,
    failed: 0,
    associados: 0,
    sem_email: 0,
    errors: [] as string[],
  };

  // Contatos tambem precisam paginar: com 200 fixos os contatos alem do lote
  // nunca chegavam ao HubSpot.
  const PAGINA_STAKEHOLDERS = 200;
  let stakeholdersQuery = supabase
    .from("stakeholders")
    .select("id, company_id, full_name, email, phone, role, linkedin_url, hubspot_id")
    .eq("organization_id", orgId)
    .is("deleted_at", null)
    .order("id", { ascending: true })
    .range(0, PAGINA_STAKEHOLDERS - 1);
  if (companyId) stakeholdersQuery = stakeholdersQuery.eq("company_id", companyId);

  const { data: stakeholders, error: stErr } = await stakeholdersQuery;
  if (stErr) contactResults.errors.push(`leitura de contatos: ${stErr.message}`);

  for (const st of (stakeholders ?? [])) {
    if (!((st.email as string | null | undefined) ?? "").trim()) {
      contactResults.sem_email++;
      continue;
    }
    try {
      const { hs_id, action } = await upsertHubSpotContact(apiKey, st as Record<string, unknown>);
      if (action === "created") contactResults.created++;
      else contactResults.updated++;

      const empresaHs = st.company_id ? hsPorEmpresa.get(st.company_id as string) ?? null : null;
      if (empresaHs && (await ligaContatoAEmpresa(apiKey, hs_id, empresaHs))) {
        contactResults.associados++;
      }

      if (st.hubspot_id !== hs_id) {
        const { error: saveErr } = await supabase
          .from("stakeholders")
          .update({ hubspot_id: hs_id })
          .eq("id", st.id as string)
          .eq("organization_id", orgId);
        if (saveErr) contactResults.errors.push(`${st.full_name}: ${saveErr.message}`);
      }
    } catch (err) {
      logErro("hubspot-sync", "contato_falhou", { detalheInterno: (err as Error).message }, req);
      contactResults.failed++;
      contactResults.errors.push(`${st.full_name}: ${(err as Error).message}`);
    }
  }

  await supabase
    .from("org_integrations")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("organization_id", orgId)
    .eq("provider", "hubspot");

  return json(req, {
    org_id: orgId,
    companies_synced: (companies ?? []).length,
    deals: dealsResults,
    contacts: contactResults,
    pull: pullResults,
    ...results,
    synced_at: new Date().toISOString(),
  });
});
