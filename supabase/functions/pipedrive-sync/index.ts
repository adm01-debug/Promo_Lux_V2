// Pipedrive sync edge function (item 40 da reverificacao).
// Empurra EMPRESAS da organizacao como organizacoes no Pipedrive, one-way como
// o HubSpot. A API do Pipedrive autentica por `api_token` na query string; o
// token fica em org_integrations (provider='pipedrive') e nunca volta ao
// navegador por esta funcao.
//
// Auth:
//  - Cron: header CRON_SERVICE_KEY (isCronAuthorized). Body: { org_id }.
//  - Admin JWT: Authorization Bearer <user jwt>, body { org_id, company_id? }.

import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { corsPara } from "../_shared/cors.ts";
import type { EmpresaParaCrm } from "../_shared/crm-empresa.ts";
import { gravarOrganizacao, organizacoesAlteradas } from "./pipedrive.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { EntradaPipedriveSync } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";

const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });

const CAMPOS =
  "id, name, website, phone, email, location, sector, description, employees, revenue, cnpj, linkedin_url, raw_data, pipedrive_id";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsPara(req) });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let orgId: string | undefined;
  let companyId: string | undefined;
  let corpo: EntradaPipedriveSync;
  const opcoesContrato = {
    escopo: "pipedrive-sync",
    headers: corsPara(req),
  };

  if (!isCronAuthorized(req)) {
    const token = (req.headers.get("authorization") ?? "").replace(
      "Bearer ",
      "",
    );
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);
    if (error || !user) return respostaDeErro({
    status: 401,
    codigo: "unauthorized",
    mensagem: "unauthorized",
    headers: corsPara(req),
  });

    const validado = await validarCorpo(
      req,
      EntradaPipedriveSync,
      opcoesContrato,
    );
    if (!validado.ok) return validado.resposta;
    corpo = validado.dados;
    orgId = corpo.org_id;
    companyId = corpo.company_id;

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
    const validado = await validarCorpo(
      req,
      EntradaPipedriveSync,
      opcoesContrato,
    );
    if (!validado.ok) return validado.resposta;
    corpo = validado.dados;
    orgId = corpo.org_id;
  }

  const acao = corpo.action;

  const { data: integracao } = await supabase
    .from("org_integrations")
    .select("config, last_synced_at")
    .eq("organization_id", orgId)
    .eq("provider", "pipedrive")
    .eq("enabled", true)
    .single();

  const config = (integracao?.config ?? {}) as { api_token?: string };
  const apiToken = config.api_token?.trim();
  if (!apiToken)
    return respostaDeErro({
    status: 400,
    codigo: "pipedrive_nao_configurado",
    mensagem: "Pipedrive nao configurado para esta org",
    headers: corsPara(req),
  });

  // --- Pull: o que o time mudou no Pipedrive desde a ultima sincronizacao ---
  let pull: {
    organizations_read: number;
    companies_updated: number;
    unmatched: number;
    errors: string[];
  } | null = null;

  if (acao === "pull" || acao === "both") {
    const desde =
      (integracao?.last_synced_at as string | null) ??
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    pull = {
      organizations_read: 0,
      companies_updated: 0,
      unmatched: 0,
      errors: [],
    };
    try {
      const alteradas = await organizacoesAlteradas(apiToken, desde);
      pull.organizations_read = alteradas.length;
      for (const org of alteradas) {
        const campos: Record<string, unknown> = {};
        if (org.name !== undefined && org.name !== null && org.name !== "") {
          campos.name = org.name;
        }
        if (
          org.address !== undefined &&
          org.address !== null &&
          org.address !== ""
        ) {
          campos.location = org.address;
        }
        if (Object.keys(campos).length === 0) continue;
        const { data: atualizadas, error } = await supabase
          .from("companies")
          .update(campos)
          .eq("organization_id", orgId)
          .eq("pipedrive_id", String(org.id))
          .is("deleted_at", null)
          .select("id");
        if (error) {
          pull.errors.push(`organizacao ${org.id}: ${error.message}`);
          continue;
        }
        if (!atualizadas || atualizadas.length === 0) {
          // Organizacao do Pipedrive que nao veio do LUX: nao entra sozinha no
          // banco -- quem escolhe o que importar e o time, nao o cron.
          pull.unmatched++;
          continue;
        }
        pull.companies_updated++;
      }
    } catch (err) {
      pull.errors.push(`leitura do Pipedrive: ${(err as Error).message}`);
    }
  }

  if (acao === "pull") {
    await supabase
      .from("org_integrations")
      .update({ last_synced_at: new Date().toISOString() })
      .eq("organization_id", orgId)
      .eq("provider", "pipedrive");
    return json(req, {
      org_id: orgId,
      action: "pull",
      pull,
      synced_at: new Date().toISOString(),
    });
  }

  // --- Push: LUX -> Pipedrive, agora casando pelo id ja gravado ------------
  let consulta = supabase
    .from("companies")
    .select(CAMPOS)
    .eq("organization_id", orgId)
    .is("deleted_at", null)
    .limit(100);
  if (companyId) consulta = consulta.eq("id", companyId);

  const { data: empresas, error: erroConsulta } = await consulta;
<<<<<<< HEAD
  if (erroConsulta)
    respostaDeErro({
      status: 500,
      codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: erroConsulta.message,
      escopo: "pipedrive-sync",
    });
=======
  if (erroConsulta) return respostaDeErro({
    status: 500,
    codigo: "consulta_falhou",
    mensagem: "Falha ao consultar as empresas.",
    headers: corsPara(req),
    detalheInterno: erroConsulta,
    escopo: "pipedrive-sync",
  });
>>>>>>> origin/main

  const resultado = {
    criadas: 0,
    atualizadas: 0,
    falhas: 0,
    erros: [] as string[],
  };

  for (const empresa of empresas ?? []) {
    const alvo = empresa as unknown as EmpresaParaCrm & {
      pipedrive_id?: string | null;
    };
    try {
      const gravada = await gravarOrganizacao(
        apiToken,
        alvo,
        alvo.pipedrive_id ?? null,
      );
      if (gravada.acao === "criada") resultado.criadas++;
      else resultado.atualizadas++;
      // Grava o vinculo assim que ele existe: e o que faz o pull (e o proximo
      // push) acertar a mesma organizacao em vez de buscar por nome.
      if (!alvo.pipedrive_id || alvo.pipedrive_id !== gravada.id_externo) {
        const { error } = await supabase
          .from("companies")
          .update({ pipedrive_id: gravada.id_externo })
          .eq("organization_id", orgId)
          .eq("id", alvo.id);
        if (error) {
          resultado.erros.push(
            `${alvo.name}: sincronizou, mas o vinculo nao foi gravado (${error.message})`,
          );
        }
      }
    } catch (err) {
      resultado.falhas++;
      resultado.erros.push(`${alvo.name}: ${(err as Error).message}`);
    }
  }

  await supabase
    .from("org_integrations")
    .update({ last_synced_at: new Date().toISOString() })
    .eq("organization_id", orgId)
    .eq("provider", "pipedrive");

  return json(req, {
    org_id: orgId,
    action: acao,
    companies_synced: (empresas ?? []).length,
    ...resultado,
    ...(pull ? { pull } : {}),
    synced_at: new Date().toISOString(),
  });
});
