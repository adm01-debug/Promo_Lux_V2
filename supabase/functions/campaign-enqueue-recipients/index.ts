// Enfileira os contatos elegiveis de uma campanha em `campaign_recipients`.
//
// Antes desta funcao, a tabela de destinatarios existia, tinha RLS e o motor de
// envio processava — mas nenhum caminho a alimentava: a tela de campanhas so
// pedia um numero de "prospects" e o botao "Enviar agora" respondia sempre
// "Sem destinatarios pendentes".
//
// A regra de quem pode receber fica em _shared/lista-destinatarios.ts (testada).
// Aqui: autenticacao de usuario + papel 'sdr' ou superior na organizacao da
// campanha, leitura sempre filtrada por organization_id e insert idempotente
// pelo indice unico (campaign_id, stakeholder_id) — reenviar a montagem nao
// duplica e nao recoloca no fluxo quem ja recebeu.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { montarDestinatarios, type ContatoElegivel, type EmpresaElegivel } from "../_shared/lista-destinatarios.ts";
import { checarEmailSemCusto, statusDeChecagem } from "../_shared/validacao-email.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { corsPara } from "../_shared/cors.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoEnfileirarDestinatarios } from "./schema.ts";

const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });

/** Pagina de 1000 em 1000 (limite padrao do PostgREST). */
const PAGINA = 1000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") return json(req, { ok: false, error: "method_not_allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json(req, { ok: false, error: "unauthorized" }, 401);
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) return json(req, { ok: false, error: "unauthorized" }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const validado = await validarCorpo(req, CorpoEnfileirarDestinatarios, {
    escopo: "campaign-enqueue-recipients",
    headers: corsPara(req),
  });
  if (!validado.ok) return validado.resposta;
  const campaignId = validado.dados.campaign_id;

  const { data: campaign, error: campErr } = await admin
    .from("campaigns")
    .select("id, organization_id")
    .eq("id", campaignId)
    .is("deleted_at", null)
    .maybeSingle();
  if (campErr) return respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: campErr, escopo: "campaign-enqueue-recipients",
  });
  if (!campaign) return json(req, { ok: false, error: "campaign_not_found" }, 404);

  // Mesmo papel da policy "SDR+ insert recipients" e do botao "Enviar agora".
  const { data: autorizado, error: permErr } = await admin.rpc("has_org_role", {
    _org_id: campaign.organization_id,
    _user_id: userData.user.id,
    _min_role: "sdr",
  });
  if (permErr) return respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: permErr, escopo: "campaign-enqueue-recipients",
  });
  if (!autorizado) return json(req, { ok: false, error: "forbidden_organization" }, 403);

  // Paginacao: sem `.range` o PostgREST corta em 1000 e a agenda ficaria
  // silenciosamente pela metade.
  const contatos: ContatoElegivel[] = [];
  for (let inicio = 0; ; inicio += PAGINA) {
    const { data, error } = await admin
      .from("stakeholders")
      .select("id, organization_id, full_name, email, company_id, deleted_at")
      .eq("organization_id", campaign.organization_id)
      .is("deleted_at", null)
      .order("id", { ascending: true })
      .range(inicio, inicio + PAGINA - 1);
    if (error) {
      logErro("campaign-enqueue-recipients", "contatos_falhou", { detalheInterno: error instanceof Error ? error.message : String(error) }, req);
      return respostaDeErro({
        status: 500,
        codigo: "contatos_falhou",
        mensagem: "Falha ao carregar os contatos da campanha.",
        headers: corsPara(req),
        detalheInterno: error,
        escopo: "campaign-enqueue-recipients",
      });
    }
    contatos.push(...((data ?? []) as ContatoElegivel[]));
    if (!data || data.length < PAGINA) break;
  }

  const empresas: EmpresaElegivel[] = [];
  const { data: empresasData, error: empErr } = await admin
    .from("companies")
    .select("id, name, deleted_at")
    .eq("organization_id", campaign.organization_id)
    .range(0, 4999);
  if (empErr) logErro("campaign-enqueue-recipients", "consulta_falhou", { detalheInterno: empErr.message }, req);
  if (empErr) return respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: empErr, escopo: "campaign-enqueue-recipients",
  });
  empresas.push(...((empresasData ?? []) as EmpresaElegivel[]));

  const { data: supressoes, error: supErr } = await admin
    .from("email_suppressions")
    .select("email")
    .eq("organization_id", campaign.organization_id)
    .range(0, 4999);
  if (supErr) logErro("campaign-enqueue-recipients", "consulta_falhou", { detalheInterno: supErr.message }, req);
  if (supErr) return respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: supErr, escopo: "campaign-enqueue-recipients",
  });

  // E-mail recusado pelo servidor (email-verify: 'invalido' ou 'inexistente')
  // sai da campanha. Contato nunca verificado (status nulo) segue valendo.
  const emailsRecusados: string[] = [];
  for (let inicio = 0; ; inicio += PAGINA) {
    const { data: recusados, error: recErr } = await admin
      .from("lusha_contacts")
      .select("email")
      .eq("organization_id", campaign.organization_id)
      .in("email_validation_status", ["invalido", "inexistente"])
      .order("id", { ascending: true })
      .range(inicio, inicio + PAGINA - 1);
    if (recErr) {
      logErro("campaign-enqueue-recipients", "consulta_falhou", { detalheInterno: recErr.message }, req);
      return respostaDeErro({
        status: 500, codigo: "consulta_falhou",
        mensagem: "Não foi possível concluir a operação.",
        detalheInterno: recErr, escopo: "campaign-enqueue-recipients",
      });
    }
    emailsRecusados.push(...((recusados ?? []) as { email: string }[]).map((c) => c.email));
    if (!recusados || recusados.length < PAGINA) break;
  }

  const montagem = montarDestinatarios(
    contatos,
    empresas,
    ((supressoes ?? []) as { email: string }[]).map((s) => s.email),
    emailsRecusados,
  );

  if (montagem.destinatarios.length === 0) {
    return json(req, {
      ok: true,
      added: 0,
      total: 0,
      jaEstavam: 0,
      ignorados: montagem.ignorados,
      reason: contatos.length === 0 ? "no_contacts" : "nothing_eligible",
    });
  }

  // `ignoreDuplicates` + indice unico (campaign_id, stakeholder_id): reenviar a
  // montagem nao duplica e nao devolve para 'pending' quem ja avancou.
  let added = 0;
  for (let i = 0; i < montagem.destinatarios.length; i += 500) {
    const lote = montagem.destinatarios.slice(i, i + 500).map((d) => ({
      ...d,
      campaign_id: campaign.id,
      status: "pending",
      current_step: 0,
      next_action_at: new Date().toISOString(),
    }));
    const { data, error } = await admin
      .from("campaign_recipients")
      .upsert(lote, { onConflict: "campaign_id,stakeholder_id", ignoreDuplicates: true })
      .select("id");
    if (error) {
      logErro("campaign-enqueue-recipients", "destinatarios_falhou", { detalheInterno: error instanceof Error ? error.message : String(error) }, req);
      return respostaDeErro({
        status: 500,
        codigo: "destinatarios_falhou",
        mensagem: "Falha ao montar a lista de envio.",
        headers: corsPara(req),
        detalheInterno: error,
        escopo: "campaign-enqueue-recipients",
      });
    }
    added += data?.length ?? 0;
  }

  const { count } = await admin
    .from("campaign_recipients")
    .select("id", { count: "exact", head: true })
    .eq("campaign_id", campaign.id)
    .eq("organization_id", campaign.organization_id);

  return json(req, {
    ok: true,
    added,
    total: count ?? null,
    jaEstavam: montagem.destinatarios.length - added,
    ignorados: montagem.ignorados,
  });
});
