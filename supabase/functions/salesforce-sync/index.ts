// Salesforce sync edge function (item 40 da reverificacao; gap G6 / R3.6).
// Empurra EMPRESAS da organizacao para o objeto Account do Salesforce e, no
// pull, traz de volta Name/Phone/Industry/BillingCity das contas alteradas,
// casando pelo companies.salesforce_id. Oportunidade (Opportunity) nao entra
// no pull: dealstage -> deals.status exige traduzir dois vocabularios
// diferentes por palpite, e isso moveria negocio de etapa sem o vendedor pedir.
//
// Auth:
//  - Cron: header CRON_SERVICE_KEY (isCronAuthorized). Body: { org_id, action? }.
//  - Admin JWT: Authorization Bearer <user jwt>, body { org_id, company_id? }.
//
// Config: org admin guarda instance_url + Connected App (client_id,
// client_secret, refresh_token) OU um access_token colado, em
// org_integrations (provider='salesforce').

import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { validarCorpo } from "../_shared/contrato.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { corsPara } from "../_shared/cors.ts";
import type { EmpresaParaCrm } from "../_shared/crm-empresa.ts";
import { contasAlteradas, gravarConta, obterToken } from "./salesforce.ts";
import type { ConfigSalesforce } from "./salesforce.ts";
import { CorpoSalesforceSync } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";

const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });

const CAMPOS =
  "id, name, website, phone, email, location, sector, description, employees, revenue, cnpj, linkedin_url, raw_data, salesforce_id";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsPara(req) });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let orgId: string | undefined;
  let companyId: string | undefined;
  let corpo: CorpoSalesforceSync;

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

    const r = await validarCorpo(req, CorpoSalesforceSync, {
      escopo: "salesforce-sync",
      headers: corsPara(req),
    });
    if (!r.ok) return r.resposta;
    corpo = r.dados;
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
    const r = await validarCorpo(req, CorpoSalesforceSync, {
      escopo: "salesforce-sync",
      headers: corsPara(req),
    });
    if (!r.ok) return r.resposta;
    corpo = r.dados;
    orgId = corpo.org_id;
  }

  const acao = corpo.action;

  const { data: integracao } = await supabase
    .from("org_integrations")
    .select("id, config, last_synced_at")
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

  let tokens: Awaited<ReturnType<typeof obterToken>>;
  try {
    tokens = await obterToken(config);
  } catch (err) {
    return respostaDeErro({
      status: 400,
      codigo: "requisicao_invalida",
<<<<<<< HEAD
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: (err as Error).message,
=======
      mensagem: "Requisicao invalida para sincronizar.",
      headers: corsPara(req),
      detalheInterno: err,
>>>>>>> origin/main
      escopo: "salesforce-sync",
    });
  }

  // Refresh pode devolver token novo: gravar para a próxima execução usar.
  if (tokens.refresh_token && tokens.refresh_token !== config.refresh_token) {
    await supabase
      .from("org_integrations")
      .update({ config: { ...config, refresh_token: tokens.refresh_token } })
      .eq("id", integracao.id);
  }

  // --- Pull: contas alteradas no Salesforce desde a ultima sincronizacao ----
  let pull: {
    accounts_read: number;
    companies_updated: number;
    unmatched: number;
    errors: string[];
  } | null = null;

  if (acao === "pull" || acao === "both") {
    const desde =
      (integracao?.last_synced_at as string | null) ??
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    pull = { accounts_read: 0, companies_updated: 0, unmatched: 0, errors: [] };
    try {
      const contas = await contasAlteradas(tokens, desde);
      pull.accounts_read = contas.length;
      for (const conta of contas) {
        const campos: Record<string, unknown> = {};
        if (conta.Name) campos.name = conta.Name;
        if (conta.Phone) campos.phone = conta.Phone;
        if (conta.Industry) campos.sector = conta.Industry;
        if (conta.BillingCity) campos.location = conta.BillingCity;
        if (Object.keys(campos).length === 0) continue;
        const { data: atualizadas, error } = await supabase
          .from("companies")
          .update(campos)
          .eq("organization_id", orgId)
          .eq("salesforce_id", conta.Id)
          .is("deleted_at", null)
          .select("id");
        if (error) {
          pull.errors.push(`conta ${conta.Id}: ${error.message}`);
          continue;
        }
        if (!atualizadas || atualizadas.length === 0) {
          // Conta que nasceu no Salesforce nao entra sozinha no banco: importar
          // e decisao do time, nao do cron.
          pull.unmatched++;
          continue;
        }
        pull.companies_updated++;
      }
    } catch (err) {
      pull.errors.push(`leitura do Salesforce: ${(err as Error).message}`);
    }
  }

  if (acao === "pull") {
    await supabase
      .from("org_integrations")
      .update({ last_synced_at: new Date().toISOString() })
      .eq("organization_id", orgId)
      .eq("provider", "salesforce");
    return json(req, {
      org_id: orgId,
      action: "pull",
      pull,
      synced_at: new Date().toISOString(),
    });
  }

  // --- Push: LUX -> Salesforce, agora casando pelo id ja gravado -----------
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
      escopo: "salesforce-sync",
    });
=======
  if (erroConsulta) return respostaDeErro({
    status: 500,
    codigo: "consulta_falhou",
    mensagem: "Falha ao consultar as empresas.",
    headers: corsPara(req),
    detalheInterno: erroConsulta,
    escopo: "salesforce-sync",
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
      salesforce_id?: string | null;
    };
    try {
      const gravada = await gravarConta(
        tokens,
        alvo,
        alvo.salesforce_id ?? null,
      );
      if (gravada.acao === "criada") resultado.criadas++;
      else resultado.atualizadas++;
      // Grava o vinculo: e ele que faz o pull achar a empresa e o proximo push
      // atualizar a mesma conta em vez de casar por nome.
      if (!alvo.salesforce_id || alvo.salesforce_id !== gravada.id_externo) {
        const { error } = await supabase
          .from("companies")
          .update({ salesforce_id: gravada.id_externo })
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
    .eq("provider", "salesforce");

  return json(req, {
    org_id: orgId,
    action: acao,
    companies_synced: (empresas ?? []).length,
    ...resultado,
    ...(pull ? { pull } : {}),
    synced_at: new Date().toISOString(),
  });
});
