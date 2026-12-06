// Salesforce sync edge function (item 40 da reverificacao).
// Empurra EMPRESAS da organizacao para o objeto Account do Salesforce, one-way
// como o HubSpot. Contas e oportunidades de volta (bidirecional) nao entram
// aqui: exigiriam escolher o dono de cada registro e como resolver conflito, e
// isso e decisao de negocio, nao de codigo.
//
// Auth:
//  - Cron: header CRON_SERVICE_KEY (isCronAuthorized). Body: { org_id }.
//  - Admin JWT: Authorization Bearer <user jwt>, body { org_id, company_id? }.
//
// Config: org admin guarda instance_url + Connected App (client_id,
// client_secret, refresh_token) OU um access_token colado, em
// org_integrations (provider='salesforce').

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { corsPara } from "../_shared/cors.ts";
import type { EmpresaParaCrm } from "../_shared/crm-empresa.ts";
import { gravarConta, obterToken } from "./salesforce.ts";
import type { ConfigSalesforce } from "./salesforce.ts";

const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });

const CAMPOS =
  "id, name, website, phone, email, location, sector, description, employees, revenue, cnpj, linkedin_url, raw_data";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsPara(req) });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let orgId: string | undefined;
  let companyId: string | undefined;

  if (!isCronAuthorized(req)) {
    const token = (req.headers.get("authorization") ?? "").replace(
      "Bearer ",
      "",
    );
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);
    if (error || !user) return json(req, { error: "unauthorized" }, 401);

    const body = (await req.json().catch(() => ({}))) as {
      org_id?: string;
      company_id?: string;
    };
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
      return json(
        req,
        { error: "apenas administradores podem sincronizar" },
        403,
      );
    }
  } else {
    const body = (await req.json().catch(() => ({}))) as { org_id?: string };
    orgId = body.org_id;
    if (!orgId)
      return json(req, { error: "org_id obrigatorio em modo cron" }, 400);
  }

  const { data: integracao } = await supabase
    .from("org_integrations")
    .select("id, config")
    .eq("organization_id", orgId)
    .eq("provider", "salesforce")
    .eq("enabled", true)
    .single();

  const config = (integracao?.config ?? {}) as ConfigSalesforce;
  if (!integracao)
    return json(
      req,
      { error: "Salesforce nao configurado para esta org" },
      400,
    );

  let tokens;
  try {
    tokens = await obterToken(config);
  } catch (err) {
    return json(req, { error: (err as Error).message }, 400);
  }

  // Refresh pode devolver token novo: gravar para a próxima execução usar.
  if (tokens.refresh_token && tokens.refresh_token !== config.refresh_token) {
    await supabase
      .from("org_integrations")
      .update({ config: { ...config, refresh_token: tokens.refresh_token } })
      .eq("id", integracao.id);
  }

  let consulta = supabase
    .from("companies")
    .select(CAMPOS)
    .eq("organization_id", orgId)
    .is("deleted_at", null)
    .limit(100);
  if (companyId) consulta = consulta.eq("id", companyId);

  const { data: empresas, error: erroConsulta } = await consulta;
  if (erroConsulta) return json(req, { error: erroConsulta.message }, 500);

  const resultado = {
    criadas: 0,
    atualizadas: 0,
    falhas: 0,
    erros: [] as string[],
  };

  for (const empresa of empresas ?? []) {
    try {
      const { acao } = await gravarConta(
        tokens,
        empresa as unknown as EmpresaParaCrm,
      );
      if (acao === "criada") resultado.criadas++;
      else resultado.atualizadas++;
    } catch (err) {
      resultado.falhas++;
      resultado.erros.push(`${empresa.name}: ${(err as Error).message}`);
    }
  }

  await supabase
    .from("org_integrations")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("organization_id", orgId)
    .eq("provider", "salesforce");

  return json(req, {
    org_id: orgId,
    companies_synced: (empresas ?? []).length,
    ...resultado,
    synced_at: new Date().toISOString(),
  });
});
