// Pipedrive sync edge function (item 40 da reverificacao).
// Empurra EMPRESAS da organizacao como organizacoes no Pipedrive, one-way como
// o HubSpot. A API do Pipedrive autentica por `api_token` na query string; o
// token fica em org_integrations (provider='pipedrive') e nunca volta ao
// navegador por esta funcao.
//
// Auth:
//  - Cron: header CRON_SERVICE_KEY (isCronAuthorized). Body: { org_id }.
//  - Admin JWT: Authorization Bearer <user jwt>, body { org_id, company_id? }.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { corsPara } from "../_shared/cors.ts";
import type { EmpresaParaCrm } from "../_shared/crm-empresa.ts";
import { gravarOrganizacao } from "./pipedrive.ts";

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
    .select("config")
    .eq("organization_id", orgId)
    .eq("provider", "pipedrive")
    .eq("enabled", true)
    .single();

  const apiToken = (
    (integracao?.config ?? {}) as { api_token?: string }
  ).api_token?.trim();
  if (!apiToken)
    return json(req, { error: "Pipedrive nao configurado para esta org" }, 400);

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
      const { acao } = await gravarOrganizacao(
        apiToken,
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
    .eq("provider", "pipedrive");

  return json(req, {
    org_id: orgId,
    companies_synced: (empresas ?? []).length,
    ...resultado,
    synced_at: new Date().toISOString(),
  });
});
