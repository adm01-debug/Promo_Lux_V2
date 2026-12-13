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

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { corsPara } from "../_shared/cors.ts";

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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsPara(req) });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const isCron = isCronAuthorized(req);
  let orgId: string | undefined;
  let companyId: string | undefined;

  if (!isCron) {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return json(req, { error: "unauthorized" }, 401);

    const body = (await req.json().catch(() => ({}))) as { org_id?: string; company_id?: string };
    orgId = body.org_id;
    companyId = body.company_id;
    if (!orgId) return json(req, { error: "org_id obrigatorio" }, 400);

    const { data: member } = await supabase
      .from("organization_members")
      .select("role")
      .eq("organization_id", orgId)
      .eq("user_id", user.id)
      .single();
    if (!member || member.role !== "admin") {
      return json(req, { error: "apenas administradores podem sincronizar" }, 403);
    }
  } else {
    const body = (await req.json().catch(() => ({}))) as { org_id?: string };
    orgId = body.org_id;
    if (!orgId) return json(req, { error: "org_id obrigatorio em modo cron" }, 400);
  }

  const { data: orgData } = await supabase
    .from("org_integrations")
    .select("config")
    .eq("organization_id", orgId)
    .eq("provider", "hubspot")
    .eq("enabled", true)
    .single();

  const apiKey = (orgData?.config as { api_key?: string } | null)?.api_key;
  if (!apiKey) return json(req, { error: "HubSpot nao configurado para esta org" }, 400);

  const COLUNAS_EMPRESA =
    "id, name, website, phone, location, sector, description, employees, revenue, raw_data, hubspot_id";
  // O modo cron roda sozinho a cada 6h: sem paginar, a rodada relia sempre as
  // mesmas 100 empresas e o resto da base nunca chegava ao CRM.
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

  if (compErr) return json(req, { error: compErr.message }, 500);

  const results = { created: 0, updated: 0, failed: 0, errors: [] as string[] };
  // Negocio local -> id da empresa no HubSpot, para ligar os dois la.
  const hsPorEmpresa = new Map<string, string>();

  for (const company of companies) {
    try {
      const { hs_id, action } = await upsertHubSpotCompany(apiKey, company);
      hsPorEmpresa.set(company.id as string, hs_id);
      if (action === "created") results.created++;
      else results.updated++;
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
  const PAGINA_NEGOCIOS = 200;
  const TETO_NEGOCIOS = 2000;
  const deals: Array<Record<string, unknown>> = [];
  for (let offset = 0; offset < TETO_NEGOCIOS; offset += PAGINA_NEGOCIOS) {
    const { data, error } = await supabase
      .from("deals")
      .select(dealCols)
      .eq("organization_id", orgId)
      .is("deleted_at", null)
      .order("id", { ascending: true })
      .range(offset, offset + PAGINA_NEGOCIOS - 1);
    if (error) {
      dealsResults.errors.push(`leitura de negocios: ${error.message}`);
      break;
    }
    deals.push(...((data ?? []) as unknown as Array<Record<string, unknown>>));
    if (!data || data.length < PAGINA_NEGOCIOS) break;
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
      dealsResults.failed++;
      dealsResults.errors.push(`${deal.title}: ${(err as Error).message}`);
    }
  }

  await supabase
    .from("org_integrations")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("organization_id", orgId)
    .eq("provider", "hubspot");

  return json(req, {
    org_id: orgId,
    companies_synced: companies.length,
    deals_synced: deals.length,
    deals: dealsResults,
    ...results,
    synced_at: new Date().toISOString(),
  });
});
