// Motor de envio de campanhas (Engagement Engine)
// Processa campaign_recipients pendentes/enfileirados de campanhas ativas,
// envia o e-mail da etapa atual usando a conta OAuth conectada da organização
// (Gmail/Outlook) e registra eventos via record_campaign_event.
//
// Isolamento multi-tenant: cada destinatário é processado dentro do escopo da
// sua organization_id, e a conta de e-mail usada é obrigatoriamente da MESMA
// organização. Nunca há envio cruzado entre organizações.
//
// Idempotência: antes de chamar o provedor, a mensagem é RESERVADA em
// campaign_messages com delivery_status = 'sending'. O índice único
// (recipient_id, step_index) faz a reserva ser exclusiva: se outra execução
// já pegou aquele destinatário, o insert falha com 23505 e o loop pula — então
// o mesmo e-mail nunca sai duas vezes por execuções sobrepostas. Depois do
// envio a reserva vira 'sent' (ou 'failed', se o provedor recusar). Reserva
// que fica presa em 'sending' é mandada para revisão humana pelo reaper
// (reap_stuck_campaign_messages), nunca reenviada automaticamente.
//
// Acionamento: cron (sem body) processa todas as campanhas ativas; POST com
// { campaign_id } processa apenas aquela campanha (trigger manual).
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { applyEmailTracking } from "../_shared/tracking-links.ts";
import { dentroDaJanela, janelaDaCampanha, proximaJanela, fusoValido } from "../_shared/send-window.ts";
import { comRodapeDeDescadastro, listUnsubscribeHeaders, unsubscribeUrl } from "../_shared/descadastro.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { personalizarModelo } from "../_shared/template-campanha.ts";
import { textoDoEnvio } from "../_shared/email-writer.ts";
import { corsPara } from "../_shared/cors.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { validarValor } from "../_shared/contrato.ts";
import { CorpoConviteOrg } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { enviarEtapa, type BancoDeEnvio, type MetaEnvio as MetaDoProvedor } from "./envio.ts";

const BATCH_PER_CAMPAIGN = 25; // limite defensivo por ciclo para respeitar rate limits do provedor

interface EmailAccount {
  id: string;
  user_id: string;
  provider: "gmail" | "outlook";
  email: string;
  display_name: string | null;
  access_token: string | null;
  refresh_token: string | null;
  expires_at: string | null;
  organization_id: string | null;
  scope_type: "user" | "organization";
  reconnect_required: boolean;
}

/** Dados de empresa/contato usados nas variaveis `{{empresa}}`, `{{cargo}}` etc. */
interface DadosContato {
  empresa: string | null;
  segmento: string | null;
  cidade: string | null;
  cargo: string | null;
}

interface Recipient {
  id: string;
  organization_id: string;
  campaign_id: string;
  company_id: string | null;
  stakeholder_id: string | null;
  email: string;
  full_name: string | null;
  status: string;
  current_step: number;
  next_action_at: string | null;
  sequence_completed_at: string | null;
  variant: string | null;
  // Texto escrito por destinatario (email-writer-bulk, I4). Nulo = usa o passo.
  personalized_subject: string | null;
  personalized_body: string | null;
  personalized_step: number | null;
}

interface Campaign {
  id: string;
  name: string;
  status: string;
  organization_id: string;
  sequence: unknown;
  ab_test_enabled: boolean | null;
  ab_winner_variant: string | null;
  send_window_enabled: boolean | null;
  send_window_start: number | null;
  send_window_end: number | null;
  send_window_days: number[] | null;
  start_date: string | null;
}


// Uma variante A/B da etapa de e-mail (subject/body alternativos).
interface SequenceVariant {
  label?: string;
  subject?: string;
  body?: string;
}

interface SequenceStep {
  id?: string;
  type?: string;
  label?: string;
  subject?: string;
  body?: string;
  // Variantes A/B para a etapa de e-mail. Quando presentes (>1), cada
  // destinatário é atribuído deterministicamente a uma variante na etapa 0.
  variants?: SequenceVariant[];
  // Campos de espera (step do tipo "wait"/"delay"): duração até a próxima etapa.
  days?: number;
  hours?: number;
  minutes?: number;
  waitDays?: number;

  waitHours?: number;
  delay?: number; // dias (compat legado)
}

function isFatalRefreshError(payload: unknown): boolean {
  const s = JSON.stringify(payload ?? "").toLowerCase();
  return (
    s.includes("invalid_grant") ||
    s.includes("invalid_client") ||
    s.includes("aadsts70008") ||
    s.includes("aadsts50173") ||
    s.includes("aadsts700082")
  );
}

class RefreshError extends Error {
  fatal: boolean;
  constructor(message: string, fatal: boolean) {
    super(message);
    this.fatal = fatal;
    this.name = "RefreshError";
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST" && req.method !== "GET") {
    return json(req, { error: "Method not allowed" }, 405);
  }

  // Gate de auth (gap R27-CRIT-01): aceita apenas
  //  - Credencial de cron (CRON_SERVICE_KEY) — cron `campaign-dispatch-10min`
  //    e automação interna, ou
  //  - JWT de usuário autenticado (POST manual "Enviar agora" do front).
  // Sem header válido → 401. Bloqueia disparo anônimo de campanhas ativas.
  const authHeader = req.headers.get("Authorization");
  const isServiceRole = isCronAuthorized(req);
  let authedUserId: string | null = null;
  if (!isServiceRole && authHeader && req.method === "POST") {
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (!userErr && userData?.user) authedUserId = userData.user.id;
  }
  if (!isServiceRole && !authedUserId) {
    return json(req, { ok: false, error: "unauthorized" }, 401);
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Trigger manual: { campaign_id }
  let campaignFilter: string | null = null;
  let corpoDaRequisicao: Record<string, unknown> = {};
  try {
    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      corpoDaRequisicao = (body && typeof body === "object") ? body as Record<string, unknown> : {};
      if (typeof body?.campaign_id === "string" && /^[0-9a-f-]{36}$/i.test(body.campaign_id)) {
        campaignFilter = body.campaign_id;
      }
    }
  } catch { /* ignore */ }

  // Convite de organizacao por e-mail (A2/R1.3): acao transacional, nao e
  // disparo de campanha. Exige JWT de usuario (nunca a credencial de cron) e
  // sai pela conta de e-mail conectada de quem convida.
  if (req.method === "POST" && corpoDaRequisicao.action === "invite-org") {
    if (isServiceRole) return json(req, { ok: false, error: "user_token_required" }, 400);
    return await enviarConvitePorEmail(admin, authedUserId!, corpoDaRequisicao, req);
  }

  // Etapa 065 (Q03-061): revisao humana de um envio preso. O reaper manda a
  // reserva travada em 'sending' para 'needs_review' e nunca reenvia sozinho —
  // quem decide e o dono, pela tela de tracking.
  if (req.method === "POST" && corpoDaRequisicao.action === "resolver-revisao") {
    if (isServiceRole) return json(req, { ok: false, error: "user_token_required" }, 400);
    return await resolverRevisaoDeEnvio(admin, authedUserId!, corpoDaRequisicao, req);
  }

  // Etapa 031 (G12-1): o gate acima so provava que existe JWT. O client de
  // service_role abaixo ignora RLS, entao um membro de qualquer organizacao
  // disparava campanha de qualquer outra (ou todas, sem filtro no corpo).
  // Agora o caminho de usuario exige identificador explicito de campanha E
  // papel 'sdr' ou superior na organizacao dela — o mesmo papel que a policy
  // "SDR+ update campaigns" exige para mexer na campanha. O agendamento (cron)
  // nao tem usuario e continua processando todas as organizacoes ativas, que e
  // o comportamento correto. O unico chamador de usuario e o botao "Enviar
  // agora" de src/components/lux/CampaignsView.tsx, que sempre envia
  // campaign_id.
  if (!isServiceRole) {
    if (!campaignFilter) return json(req, { ok: false, error: "forbidden_bulk_dispatch" }, 403);
    const { data: alvo, error: alvoErr } = await admin
      .from("campaigns")
      .select("organization_id")
      .eq("id", campaignFilter)
      .maybeSingle();
    if (alvoErr) respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: alvoErr.message, escopo: "campaign-dispatch",
    });
    if (!alvo) return json(req, { ok: false, error: "campaign_not_found" }, 404);
    const { data: autorizado, error: permErr } = await admin.rpc("has_org_role", {
      _org_id: (alvo as { organization_id: string }).organization_id,
      _user_id: authedUserId!,
      _min_role: "sdr",
    });
    if (permErr) respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: permErr.message, escopo: "campaign-dispatch",
    });
    if (!autorizado) return json(req, { ok: false, error: "forbidden_organization" }, 403);
  }

  let cq = admin
    .from("campaigns")
    .select("id, name, status, organization_id, sequence, ab_test_enabled, ab_winner_variant, send_window_enabled, send_window_start, send_window_end, send_window_days, start_date")
    .eq("status", "active")
    // Data de inicio configuravel: sem data, dispara assim que ativa; com data
    // futura, a campanha espera o dia marcado.
    .or(`start_date.is.null,start_date.lte.${new Date().toISOString()}`)
    .is("deleted_at", null);
  if (campaignFilter) cq = cq.eq("id", campaignFilter);

  const { data: campaigns, error: campErr } = await cq;
  if (campErr) respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: campErr.message, escopo: "campaign-dispatch",
  });

  const results: Record<string, unknown>[] = [];

  for (const campaign of (campaigns ?? []) as Campaign[]) {
    try {
      // Etapa 108: so dispara campanha que tem sequencia e pode ativar.
      // Antes disso o laco entrava em toda campanha "active" e so descobria a
      // falta de sequencia ou de conta de e-mail depois de comecar o envio.
      const canRun = checkCampaignCanRun(campaign);
      if (!canRun.ok) {
        results.push({ campaign_id: campaign.id, skipped: true, reason: canRun.reason });
        continue;
      }

      const res = await processCampaign(admin, campaign, req);
      results.push({ campaign_id: campaign.id, ...res });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      logErro("campaign-dispatch", "falha ao processar campanha", { campaign_id: campaign.id, error: msg }, req);
      results.push({ campaign_id: campaign.id, error: msg });
    }
  }

  return json(req, { processed_campaigns: results.length, results });
});

/**
 * Convite de organizacao por e-mail (A2/R1.3).
 *
 * `organization_invites` guarda so o token — o link e o que vale. Ate aqui o
 * admin precisava copiar o link e mandar por fora. Esta acao entrega o MESMO
 * link pela conta de e-mail ja conectada de quem convida (Gmail/Outlook OAuth),
 * sem criar tabela, coluna ou provedor novo.
 */
async function enviarConvitePorEmail(
  admin: SupabaseClient,
  authedUserId: string,
  body: Record<string, unknown>,
  req: Request,
): Promise<Response> {
  // O corpo ja foi lido pelo handler, entao a validacao recebe o valor.
  const validado = validarValor(body, CorpoConviteOrg, {
    escopo: "campaign-dispatch",
    headers: corsPara(req),
  });
  if (!validado.ok) return validado.resposta;
  const token = validado.dados.invite_token;
  const email = validado.dados.email;
  const inviteUrl = validado.dados.invite_url;

  const { data: convite, error: conviteErr } = await admin
    .from("organization_invites")
    .select("id, organization_id, role, expires_at, revoked, accepted_at")
    .eq("token", token)
    .maybeSingle();
  if (conviteErr) respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: conviteErr.message, escopo: "campaign-dispatch",
  });
  if (!convite) return json(req, { ok: false, error: "invite_not_found" }, 404);

  const inv = convite as {
    id: string;
    organization_id: string;
    role: string;
    expires_at: string;
    revoked: boolean;
    accepted_at: string | null;
  };
  if (inv.revoked || inv.accepted_at) return json(req, { ok: false, error: "invite_inactive" }, 409);
  if (new Date(inv.expires_at).getTime() < Date.now()) {
    return json(req, { ok: false, error: "invite_expired" }, 409);
  }

  // Mesmo papel que a policy de convite exige: admin da organizacao.
  const { data: autorizado, error: permErr } = await admin.rpc("has_org_role", {
    _org_id: inv.organization_id,
    _user_id: authedUserId,
    _min_role: "admin",
  });
  if (permErr) respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: permErr.message, escopo: "campaign-dispatch",
  });
  if (!autorizado) return json(req, { ok: false, error: "forbidden_organization" }, 403);

  const { data: org } = await admin
    .from("organizations")
    .select("name")
    .eq("id", inv.organization_id)
    .maybeSingle();
  const nomeDaOrg = (org as { name?: string } | null)?.name?.trim() || "sua organizacao";

  const { data: contas, error: contasErr } = await admin
    .from("email_accounts")
    .select("id, user_id, provider, email, display_name, access_token, refresh_token, expires_at, organization_id, scope_type, reconnect_required")
    .eq("user_id", authedUserId)
    .eq("active", true)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (contasErr) respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: contasErr.message, escopo: "campaign-dispatch",
  });
  const conta = ((contas ?? []) as EmailAccount[])
    .find((c) => !c.reconnect_required && (c.access_token || c.refresh_token)) ?? null;
  if (!conta) {
    return json(req, {
      ok: false,
      error: "no_email_account",
      hint: "Conecte uma conta de e-mail em Configuracoes para enviar convites por e-mail.",
    }, 409);
  }

  const assunto = `Convite para ${nomeDaOrg} no LUX`;
  const texto = [
    `Voce foi convidado para a organizacao ${nomeDaOrg} no LUX com o papel ${inv.role}.`,
    "",
    "Aceite o convite neste link:",
    inviteUrl,
    "",
    `O link expira em ${new Date(inv.expires_at).toLocaleDateString("pt-BR")}.`,
  ].join("\n");
  const html = [
    `<p>Voce foi convidado para a organizacao <strong>${nomeDaOrg}</strong> no LUX com o papel <strong>${inv.role}</strong>.</p>`,
    `<p><a href="${inviteUrl}">Aceitar o convite</a></p>`,
    `<p>O link expira em ${new Date(inv.expires_at).toLocaleDateString("pt-BR")}.</p>`,
  ].join("\n");

  try {
    const fresca = await ensureFreshToken(admin, conta);
    const meta = fresca.provider === "gmail"
      ? await sendGmail(fresca, email, assunto, texto, null, html, null, null)
      : await sendOutlook(fresca, email, assunto, texto, html, null);
    return json(req, {
      ok: true,
      provider: fresca.provider,
      from: fresca.email,
      provider_message_id: meta.providerMessageId,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    logErro("campaign-dispatch", "falha ao enviar convite por e-mail", { invite_id: inv.id, error: msg }, req);
    return json(req, { ok: false, error: "send_failed", detail: msg.slice(0, 300) }, 502);
  }
}

/**
 * Etapa 065 (Q03-061) — revisao humana de um envio preso em 'sending'.
 *
 * O reaper marca a reserva como 'needs_review' porque nao ha como saber se o
 * e-mail saiu. A decisao e sempre de quem opera:
 *  - `reenviar`: o e-mail NAO saiu. A reserva volta para 'failed' e o
 *    destinatario volta ao topo da fila; o motor envia no proximo ciclo
 *    (nao enviamos aqui para nao ter dois caminhos de envio).
 *  - `marcar_enviado`: o e-mail saiu. A reserva vira 'sent' e a etapa avanca,
 *    sem nova mensagem.
 * Qualquer outra coisa e recusada: nada de "reenviar automaticamente".
 */
async function resolverRevisaoDeEnvio(
  admin: SupabaseClient,
  authedUserId: string,
  body: Record<string, unknown>,
  req: Request,
): Promise<Response> {
  const messageId = typeof body.message_id === "string" ? body.message_id : "";
  const acao = typeof body.acao === "string" ? body.acao : "";
  if (!/^[0-9a-f-]{36}$/i.test(messageId)) {
    return json(req, { ok: false, error: "message_id_invalido" }, 400);
  }
  if (acao !== "reenviar" && acao !== "marcar_enviado") {
    return json(req, { ok: false, error: "acao_invalida" }, 400);
  }

  const { data: mensagem, error: msgErr } = await admin
    .from("campaign_messages")
    .select("id, campaign_id, recipient_id, step_index, delivery_status, send_error")
    .eq("id", messageId)
    .maybeSingle();
  if (msgErr) respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: msgErr.message, escopo: "campaign-dispatch",
  });
  if (!mensagem) return json(req, { ok: false, error: "message_not_found" }, 404);

  // A linha crua do banco traz send_error, que o select explicito nao declara no tipo gerado.
  const msg = mensagem as unknown as {
    id: string;
    campaign_id: string;
    recipient_id: string;
    step_index: number;
    delivery_status: string | null;
    send_error: string | null;
  };
  // So o estado que o reaper criou pode ser resolvido. 'sending' ainda pode
  // estar em andamento e 'sent'/'failed' ja tiveram definicao.
  if (msg.delivery_status !== "needs_review") {
    return json(req, { ok: false, error: "message_not_in_review", delivery_status: msg.delivery_status }, 409);
  }

  const { data: campanha, error: campErr } = await admin
    .from("campaigns")
    .select("organization_id")
    .eq("id", msg.campaign_id)
    .maybeSingle();
  if (campErr) respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: campErr.message, escopo: "campaign-dispatch",
  });
  if (!campanha) return json(req, { ok: false, error: "campaign_not_found" }, 404);

  const { data: autorizado, error: permErr } = await admin.rpc("has_org_role", {
    _org_id: (campanha as { organization_id: string }).organization_id,
    _user_id: authedUserId,
    _min_role: "sdr",
  });
  if (permErr) respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: permErr.message, escopo: "campaign-dispatch",
  });
  if (!autorizado) return json(req, { ok: false, error: "forbidden_organization" }, 403);

  // As duas escritas sao condicionais ao estado 'needs_review': duas pessoas
  // clicando ao mesmo tempo resolvem uma vez so.
  if (acao === "marcar_enviado") {
    const { data: confirmadas, error: updErr } = await admin.from("campaign_messages")
      .update({
        delivery_status: "sent",
        send_error: `${(msg.send_error ?? "").slice(0, 400)} | [manual] confirmado como enviado`.trim(),
      })
      .eq("id", msg.id)
      .eq("delivery_status", "needs_review");
    if (updErr) respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: updErr.message, escopo: "campaign-dispatch",
    });
    const confirmadasLista = (confirmadas as unknown[] | null) ?? [];
    if (confirmadasLista.length === 0) {
      return json(req, { ok: false, error: "conflito_de_estado" }, 409);
    }
    await admin.rpc("advance_recipient_step", {
      _recipient_id: msg.recipient_id,
      _next_step: msg.step_index + 1,
      _next_action_at: new Date().toISOString(),
      _completed: false,
      _error: null,
    });
    return json(req, { ok: true, acao, delivery_status: "sent" });
  }

  const { data: liberadas, error: libErr } = await admin.from("campaign_messages")
    .update({
      delivery_status: "failed",
      send_error: `${(msg.send_error ?? "").slice(0, 400)} | [manual] liberado para reenvio, o e-mail nao saiu`.trim(),
    })
    .eq("id", msg.id)
    .eq("delivery_status", "needs_review");
  if (libErr) respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: libErr.message, escopo: "campaign-dispatch",
  });
  const liberadasLista = (liberadas as unknown[] | null) ?? [];
  if (liberadasLista.length === 0) {
    return json(req, { ok: false, error: "conflito_de_estado" }, 409);
  }
  // Volta ao topo da fila: o motor reenvia no proximo ciclo pela reserva
  // 'failed', que e o unico estado que ele retoma.
  await admin.rpc("advance_recipient_step", {
    _recipient_id: msg.recipient_id,
    _next_step: msg.step_index,
    _next_action_at: new Date().toISOString(),
    _completed: false,
    _error: null,
  });
  return json(req, { ok: true, acao, delivery_status: "failed", agendado: true });
}

function checkCampaignCanRun(campaign: Campaign): { ok: true } | { ok: false; reason: string } {
  if (campaign.status === "completed") {
    return { ok: false, reason: "campaign_completed" };
  }
  if (campaign.status !== "active") {
    return { ok: false, reason: "campaign_not_active" };
  }
  const steps = normalizeSequence(campaign.sequence, campaign.name);
  if (steps.length === 0) return { ok: false, reason: "empty sequence" };
  return { ok: true };
}

async function processCampaign(admin: SupabaseClient, campaign: Campaign, req?: Request) {
  // Conta de e-mail ativa da MESMA organização (isolamento multi-tenant).
  const { data: accounts, error: accErr } = await admin
    .from("email_accounts")
    .select("id,user_id,provider,email,display_name,access_token,refresh_token,expires_at,organization_id,scope_type,reconnect_required")
    .eq("organization_id", campaign.organization_id)
    .eq("active", true)
    .eq("reconnect_required", false)
    .order("updated_at", { ascending: false })
    .limit(1);

  if (accErr) throw new Error(`load email account: ${accErr.message}`);
  const account = (accounts?.[0] as EmailAccount | undefined) ?? undefined;
  if (!account) {
    return { skipped: true, reason: "no active email account for organization", sent: 0, failed: 0 };
  }

  // Normaliza a sequência: lista de etapas (email/wait). Sem etapas → nada a fazer.
  const steps = normalizeSequence(campaign.sequence, campaign.name);
  if (steps.length === 0) {
    return { skipped: true, reason: "empty sequence", sent: 0, failed: 0 };
  }

  // Destinatários prontos para a PRÓXIMA etapa:
  //  - sequência ainda não concluída
  //  - horário de próxima ação já chegou (respeita waits/delays)
  //  - não responderam / descadastraram / bounce (reply-detection pausa a sequência)
  const nowIso = new Date().toISOString();
  const { data: recipients, error: recErr } = await admin
    .from("campaign_recipients")
    .select("id,organization_id,campaign_id,company_id,stakeholder_id,email,full_name,status,current_step,next_action_at,sequence_completed_at,variant,personalized_subject,personalized_body,personalized_step")
    .eq("campaign_id", campaign.id)
    .eq("organization_id", campaign.organization_id) // defesa extra de isolamento
    .is("sequence_completed_at", null)
    // Só 'pending' ou 'queued' (o que o comentário de idempotência sempre disse).
    .in("status", ["pending", "queued"])
    .lte("next_action_at", nowIso)
    .order("next_action_at", { ascending: true })
    .limit(BATCH_PER_CAMPAIGN);

  if (recErr) throw new Error(`load recipients: ${recErr.message}`);
  if (!recipients || recipients.length === 0) {
    return { skipped: false, reason: "no recipients ready", sent: 0, failed: 0 };
  }

  // Dados de empresa e cargo para as variaveis de modelo ({{empresa}},
  // {{segmento}}, {{cidade}}, {{cargo}}). Uma consulta por lista, sempre com
  // filtro de organizacao: mesmo que um id de outra org apareca, a RLS e o
  // filtro devolvem nada. Falha aqui nao derruba o envio — o modelo so fica
  // sem aquela variavel.
  const dadosContato = await carregarDadosContato(admin, campaign.organization_id, recipients);

  // C6 — janela de envio por fuso do destinatario. Desligada (padrao), nada
  // muda: nenhuma consulta extra e o disparo segue igual.
  const janela = janelaDaCampanha(campaign);
  const fusos = janela.enabled
    ? await carregarFusos(admin, campaign.organization_id, recipients)
    : new Map<string, string>();

  // C13 — aquecimento (warm-up) de domínio. Sem perfil configurado a RPC libera
  // tudo (no_profile); com perfil aplica teto diário, dias e janela de envio.
  const { data: warmup, error: warmupErr } = await admin.rpc("get_warmup_slot", {
    _org_id: campaign.organization_id,
    _campaign_id: campaign.id,
  });
  if (warmupErr) throw new Error(`get_warmup_slot: ${warmupErr.message}`);
  const slot = Array.isArray(warmup) ? warmup[0] : warmup;

  if (slot && slot.allowed === false) {
    return {
      skipped: true,
      reason: `warmup: ${slot.reason}`,
      sent: 0, failed: 0, waiting: 0, completed: 0,
      warmup_reason: slot.reason,
    };
  }

  // Lista de supressão (compliance/deliverability): e-mails que descadastraram,
  // sofreram bounce ou reclamaram em QUALQUER campanha desta organização não
  // podem mais ser contatados. Consulta apenas os e-mails do batch corrente.
  const batchEmails = Array.from(
    new Set(
      (recipients as Recipient[])
        .map((r) => (r.email ? r.email.trim().toLowerCase() : ""))
        .filter((e) => e.length > 0),
    ),
  );
  const suppressed = new Set<string>();
  if (batchEmails.length > 0) {
    // Regra: só o descadastro ATIVO bloqueia envio. Registro na lixeira
    // (`deleted_at` preenchido) foi removido da lista pela equipe e não vale.
    const { data: supRows, error: supErr } = await admin
      .from("email_suppressions")
      .select("email")
      .eq("organization_id", campaign.organization_id)
      .is("deleted_at", null)
      .in("email", batchEmails);
    if (supErr) throw new Error(`load suppressions: ${supErr.message}`);
    for (const row of supRows ?? []) {
      if (row?.email) suppressed.add(String(row.email).toLowerCase());
    }
  }

  // H16 — consentimento por titular (LGPD art. 8): quem registrou revogacao da
  // finalidade `marketing_email` nao recebe a campanha, mesmo sem nunca ter
  // passado pelo descadastro. Titular sem registro continua recebendo (mesma
  // regra de `consentimento_permite`, default = libera).
  const consentRevoked = new Set<string>();
  if (batchEmails.length > 0) {
    const { data: consentRows, error: consentErr } = await admin
      .from("consentimento_atual")
      .select("subject_email")
      .eq("organization_id", campaign.organization_id)
      .eq("finalidade", "marketing_email")
      .eq("status", "revogado")
      .in("subject_email", batchEmails);
    if (consentErr) throw new Error(`load consent: ${consentErr.message}`);
    for (const row of consentRows ?? []) {
      if (row?.subject_email) consentRevoked.add(String(row.subject_email).toLowerCase());
    }
  }



  let fresh: EmailAccount;
  try {
    fresh = await ensureFreshToken(admin, account);
  } catch (e) {
    if (e instanceof RefreshError && e.fatal) {
      await admin.from("email_accounts")
        .update({ reconnect_required: true, last_error: e.message })
        .eq("id", account.id);
    }
    throw new Error(`token refresh: ${e instanceof Error ? e.message : String(e)}`, { cause: e });
  }

  let sent = 0;
  let failed = 0;
  let waiting = 0;
  let completed = 0;

  // Teto do ciclo: o lote nunca passa do que resta no aquecimento.
  const remaining = typeof slot?.remaining === "number" ? slot.remaining : null;
  const batch = remaining === null ? recipients.length : Math.min(recipients.length, remaining);
  const queue = (recipients as Recipient[]).slice(0, batch);

  for (const r of queue) {
    // Determina a etapa corrente. Fora dos limites → conclui a sequência.
    const stepIdx = clampStep(r.current_step, steps.length);
    if (stepIdx >= steps.length) {
      await admin.rpc("advance_recipient_step", {
        _recipient_id: r.id, _next_step: steps.length, _next_action_at: new Date().toISOString(),
        _completed: true, _error: null,
      });
      completed++;
      continue;
    }

    // C6 — fora da janela local do destinatario: nao envia, apenas reagenda
    // para a abertura seguinte mantendo a mesma etapa.
    if (janela.enabled) {
      const fuso = fusoValido(r.company_id ? fusos.get(r.company_id) : null);
      const agora = new Date();
      if (!dentroDaJanela(agora, fuso, janela)) {
        await admin.rpc("advance_recipient_step", {
          _recipient_id: r.id, _next_step: stepIdx,
          _next_action_at: proximaJanela(agora, fuso, janela).toISOString(),
          _completed: false, _error: null,
        });
        waiting++;
        continue;
      }
    }

    // Etapas de espera (wait/delay): apenas agenda a próxima ação e avança.
    const cur = steps[stepIdx];
    if (isWaitStep(cur)) {
      const nextAt = new Date(Date.now() + waitMs(cur)).toISOString();
      const isLast = stepIdx + 1 >= steps.length;
      await admin.rpc("advance_recipient_step", {
        _recipient_id: r.id, _next_step: stepIdx + 1, _next_action_at: nextAt,
        _completed: isLast, _error: null,
      });
      if (isLast) completed++; else waiting++;
      continue;
    }

    // Etapa de e-mail: validação defensiva do endereço.
    if (!r.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)) {
      await admin.rpc("record_campaign_event", {
        _recipient_id: r.id, _event_type: "failed", _url: null, _ip: null, _ua: null,
      });
      await admin.rpc("advance_recipient_step", {
        _recipient_id: r.id, _next_step: steps.length, _next_action_at: new Date().toISOString(),
        _completed: true, _error: "invalid email address",
      });
      failed++;
      continue;
    }

    // Supressão: e-mail na lista de bloqueio da org → descadastra o
    // destinatário (encerra a sequência) e nunca envia. Idempotente.
    if (suppressed.has(r.email.trim().toLowerCase())) {
      await admin.rpc("record_campaign_event", {
        _recipient_id: r.id, _event_type: "unsubscribe", _url: null, _ip: null, _ua: null,
      });
      await admin.rpc("advance_recipient_step", {
        _recipient_id: r.id, _next_step: steps.length, _next_action_at: new Date().toISOString(),
        _completed: true, _error: "suppressed",
      });
      continue;
    }

    // Consentimento revogado (H16): nao envia e encerra a sequencia. Nao grava
    // evento de descadastro para nao inflar a metrica de opt-out — a prova de
    // quem revogou ja esta em `consent_records`.
    if (consentRevoked.has(r.email.trim().toLowerCase())) {
      await admin.rpc("advance_recipient_step", {
        _recipient_id: r.id, _next_step: steps.length, _next_action_at: new Date().toISOString(),
        _completed: true, _error: "consent_revoked",
      });
      continue;
    }


    // Seleção de variante A/B: apenas a etapa 0 decide (etapas seguintes
    // herdam o conteúdo padrão da etapa). Atribuição determinística por
    // destinatário para consistência entre reprocessamentos e persistência
    // do rótulo escolhido em campaign_recipients.variant.
    const variants = emailVariants(cur);
    let assignedVariant: string | null;
    let chosen: SequenceVariant = { subject: cur.subject, body: cur.body };
    if (stepIdx === 0 && variants.length > 1) {
      // Se já há vencedora decidida (auto-winner), todos os novos destinatários
      // recebem a variante vencedora; caso contrário, split determinístico.
      const winner = campaign.ab_winner_variant?.trim() || null;
      let idx = winner ? indexOfVariant(variants, winner) : -1;
      if (idx < 0) idx = pickVariantIndex(r.id, variants.length);
      chosen = variants[idx];
      assignedVariant = chosen.label?.trim() || variantLabel(idx);
      if (assignedVariant !== r.variant) {
        await admin.from("campaign_recipients")
          .update({ variant: assignedVariant })
          .eq("id", r.id);
      }
    }


    const dados = {
      full_name: r.full_name,
      email: r.email,
      empresa: null,
      segmento: null,
      cidade: null,
      cargo: null,
      remetente: account.display_name || account.email,
      ...(dadosContato.get(r.id) ?? {}),
    };
    const padrao = {
      subject: personalizarModelo(
        chosen.subject?.trim() || cur.subject?.trim() || campaign.name,
        dados,
      ),
      body: personalizarModelo(
        chosen.body?.trim() || cur.body?.trim() || defaultBody(campaign.name),
        dados,
      ),
    };
    // I4: texto escrito para este destinatario (email-writer-bulk) vence o passo
    // da sequencia, mas so no passo a que foi escrito — follow-ups continuam
    // vindo da sequencia.
    const texto = textoDoEnvio(
      {
        subject: r.personalized_subject,
        body: r.personalized_body,
        step: r.personalized_step,
      },
      stepIdx,
      padrao,
    );
    const subject = texto.subject;
    let body = texto.body;

    // Item 33: sem link de descadastro o contato nao tem como pedir para parar
    // (LGPD art. 18, §2) e os provedores penalizam o remetente. Assinado com o
    // mesmo segredo do tracking; sem segredo nao ha link (o envio segue).
    const segredoDescadastro = Deno.env.get("TRACKING_SIGNING_SECRET");
    const basePublica = Deno.env.get("PUBLIC_SUPABASE_URL") || Deno.env.get("SUPABASE_URL") || "";
    const linkDescadastro = segredoDescadastro && basePublica
      ? await unsubscribeUrl(basePublica, r.id, segredoDescadastro)
      : null;
    if (linkDescadastro) body = comRodapeDeDescadastro(body, linkDescadastro);

    // Tracking de open/click: monta o HTML (pixel + links assinados) quando o
    // segredo está configurado. Senão, envia apenas texto simples (sem
    // telemetria) — nunca quebra o envio.
    let htmlBody: string | null = null;
    const trackingSecret = Deno.env.get("TRACKING_SIGNING_SECRET");
    const publicBase = Deno.env.get("PUBLIC_SUPABASE_URL") || Deno.env.get("SUPABASE_URL") || "";
    if (trackingSecret && publicBase) {
      try {
        // C3: UTM nos links rastreados — sem isso o clique chegava no site do
        // cliente sem dizer de qual campanha/passo veio, e o relatório de
        // conversão do cliente não atribuía nada ao e-mail.
        const slugCampanha = campaign.name
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 60) || campaign.id;
        htmlBody = (await applyEmailTracking(publicBase, r.id, body, trackingSecret, undefined, {
          source: "promo-lux",
          medium: "email",
          campaign: slugCampanha,
          content: "passo-" + stepIdx + (assignedVariant ? "-" + assignedVariant : ""),
        })).html;
      } catch {
        htmlBody = null; // tracking é best-effort; envio nunca falha por isso
      }
    }

    // Reutiliza thread da primeira mensagem para manter o encadeamento (follow-ups).
    const thread = await firstThreadFor(admin, r.id);
    // Instante unico da reserva: o mesmo valor vai para sent_at e para
    // sending_started_at, e o reaper mede o prazo a partir dele.
    const agoraDoEnvio = new Date().toISOString();

    // RESERVA ANTES DE ENVIAR (etapa 061) e reenvio seguro da etapa que o
    // provedor recusou (etapa 065). O modulo `envio.ts` concentra reserva,
    // envio e confirmacao de UM destinatario, com o provedor injetado; e
    // coberto por teste proprio (A-132).
    const resultado = await enviarEtapa(
      admin as unknown as BancoDeEnvio,
      {
        organization_id: r.organization_id,
        user_id: fresh.user_id,
        campaign_id: r.campaign_id,
        recipient_id: r.id,
        email_account_id: fresh.id,
        step_index: stepIdx,
        provider: fresh.provider,
        subject,
        sent_at: agoraDoEnvio,
        delivery_status: "sending",
        sending_started_at: agoraDoEnvio,
      },
      () => enviarPeloProvedor(fresh, r.email, subject, body, thread, htmlBody, linkDescadastro),
    );

    if (resultado.situacao === "reserva_em_andamento") {
      // Ja existe reserva em sending/sent/needs_review: nada sai e a etapa nao
      // avanca. O destinatario ja foi empurrado para fora do topo da fila.
      waiting++;
      continue;
    }

    if (resultado.situacao === "enviado") {
      // Evento "sent" apenas na primeira mensagem da sequência (métrica de envio).
      if (stepIdx === 0) {
        await admin.rpc("record_campaign_event", {
          _recipient_id: r.id, _event_type: "sent", _url: null, _ip: null, _ua: null,
        });
      }

      // Avança para a próxima etapa; se era a última, conclui.
      const isLast = stepIdx + 1 >= steps.length;
      await admin.rpc("advance_recipient_step", {
        _recipient_id: r.id,
        _next_step: stepIdx + 1,
        _next_action_at: new Date().toISOString(),
        _completed: isLast,
        _error: null,
      });
      sent++;
      if (isLast) completed++;
      continue;
    }

    // "recusado" (nova tentativa agendada) ou "esgotado" (destinatario marcado
    // como falho e fora da fila). O e-mail nao entra no log: dado pessoal.
    logErro("campaign-dispatch", "falha ao enviar", {
      recipient_id: r.id, step: stepIdx, tentativa: resultado.tentativas, esgotado: resultado.situacao === "esgotado",
      error: resultado.erro ?? "",
    }, req);
    if (stepIdx === 0) {
      await admin.rpc("record_campaign_event", {
        _recipient_id: r.id, _event_type: "failed", _url: null, _ip: null, _ua: null,
      });
    }
    failed++;
  }

  // Avalia seleção automática de vencedor A/B (opt-in via ab_test_enabled).
  // A função é idempotente e barata; ignora campanhas sem teste ativo.
  // Consome o aquecimento com o número real de envios bem-sucedidos.
  if (sent > 0) {
    const { error: consumeErr } = await admin.rpc("consume_warmup_slot", {
      _campaign_id: campaign.id,
      _count: sent,
    });
    if (consumeErr) logErro("campaign-dispatch", "falha ao consumir aquecimento", { campaign_id: campaign.id, error: consumeErr.message }, req);
  }

  if (campaign.ab_test_enabled) {
    await admin.rpc("decide_ab_winner", { _campaign_id: campaign.id });
  }

  return { skipped: false, sent, failed, waiting, completed, account: fresh.email, warmup_remaining: typeof slot?.remaining === "number" ? slot.remaining - sent : null };
}

/** Normaliza a sequência JSONB em uma lista de etapas ordenadas (email/wait). */
function normalizeSequence(sequence: unknown, campaignName: string): SequenceStep[] {
  if (!Array.isArray(sequence)) return [];
  const steps = (sequence as SequenceStep[]).filter(
    (s) => s && typeof s === "object",
  );
  // Se não houver nenhuma etapa de e-mail, cria uma etapa padrão única.
  if (!steps.some((s) => !isWaitStep(s))) {
    return [{ type: "email", subject: campaignName, body: defaultBody(campaignName) }];
  }
  return steps;
}

function isWaitStep(step: SequenceStep): boolean {
  const t = (step.type || "").toLowerCase();
  return t === "wait" || t === "delay";
}

/**
 * Extrai as variantes A/B de uma etapa de e-mail. Se `variants` estiver
 * ausente ou vazio, retorna uma única variante com o conteúdo direto da etapa.
 * Variantes inválidas (sem subject e sem body) são descartadas.
 */
function emailVariants(step: SequenceStep): SequenceVariant[] {
  const raw = Array.isArray(step.variants) ? step.variants : [];
  const valid = raw.filter(
    (v) => v && typeof v === "object" &&
      ((v.subject && v.subject.trim()) || (v.body && v.body.trim())),
  );
  if (valid.length === 0) return [{ subject: step.subject, body: step.body }];
  return valid;
}

/** Rótulo padrão de variante por índice: 0 -> "A", 1 -> "B", ... */
function variantLabel(idx: number): string {
  if (idx < 26) return String.fromCharCode(65 + idx);
  return `V${idx + 1}`;
}

/** Índice da variante cujo rótulo (explícito ou derivado) casa com `label`. */
function indexOfVariant(variants: SequenceVariant[], label: string): number {
  return variants.findIndex(
    (v, i) => (v.label?.trim() || variantLabel(i)) === label,
  );
}


/**
 * Atribuição determinística de variante a partir do UUID do destinatário.
 * Hash simples (FNV-1a) sobre o id garante distribuição estável e reprodutível
 * sem depender de aleatoriedade — reprocessar o mesmo destinatário mantém a
 * mesma variante.
 */
function pickVariantIndex(recipientId: string, count: number): number {
  let h = 2166136261;
  for (let i = 0; i < recipientId.length; i++) {
    h ^= recipientId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % count;
}



/** Duração de uma etapa de espera em milissegundos (mínimo 1 minuto). */
function waitMs(step: SequenceStep): number {
  const days = num(step.days) + num(step.waitDays) + num(step.delay);
  const hours = num(step.hours) + num(step.waitHours);
  const minutes = num(step.minutes);
  const ms = ((days * 24 + hours) * 60 + minutes) * 60 * 1000;
  return ms > 0 ? ms : 60 * 1000;
}

function num(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function clampStep(step: unknown, len: number): number {
  const n = typeof step === "number" && Number.isFinite(step) ? Math.floor(step) : 0;
  return n < 0 ? 0 : Math.min(n, len);
}

/** Recupera thread/RFC id da primeira mensagem enviada ao destinatário (para follow-ups). */
async function firstThreadFor(
  admin: SupabaseClient,
  recipientId: string,
): Promise<{ threadId: string | null; rfc822: string | null } | null> {
  const { data } = await admin
    .from("campaign_messages")
    .select("thread_id, rfc822_message_id")
    .eq("recipient_id", recipientId)
    .order("step_index", { ascending: true })
    .limit(1);
  const row = data?.[0];
  if (!row) return null;
  return { threadId: row.thread_id ?? null, rfc822: row.rfc822_message_id ?? null };
}



function defaultBody(campaignName: string): string {
  return `Olá {{nome}},\n\nEntramos em contato através da campanha "${campaignName}".\n\nAtenciosamente,\nEquipe LUX IA`;
}

/**
 * Carrega empresa e cargo de cada destinatario do lote, para as variaveis de
 * modelo. Duas consultas por lote (nao por destinatario), sempre filtrando por
 * organizacao. Devolve um mapa `recipient_id -> DadosContato`, com `null` onde
 * o cadastro nao tem o dado (a variavel vira string vazia, nunca o `{{...}}`).
 */
/**
 * C6 — fuso horario por empresa do lote (`company_id -> timezone`). Uma
 * consulta por lote, filtrada por organizacao. Falha aqui nao derruba o envio:
 * a empresa sem fuso cai no padrao da operacao.
 */
async function carregarFusos(
  admin: SupabaseClient,
  orgId: string,
  recipients: Recipient[],
): Promise<Map<string, string>> {
  const mapa = new Map<string, string>();
  const ids = [...new Set(recipients.map((r) => r.company_id).filter((v): v is string => !!v))];
  if (ids.length === 0) return mapa;
  const { data, error } = await admin
    .from("companies")
    .select("id,timezone")
    .eq("organization_id", orgId)
    .in("id", ids);
  if (!error) {
    for (const c of data ?? []) {
      const fuso = (c as { timezone: string | null }).timezone;
      if (fuso) mapa.set((c as { id: string }).id, fuso);
    }
  }
  return mapa;
}

async function carregarDadosContato(
  admin: SupabaseClient,
  orgId: string,
  recipients: Recipient[],
): Promise<Map<string, DadosContato>> {
  const mapa = new Map<string, DadosContato>();
  const idsEmpresa = [...new Set(recipients.map((r) => r.company_id).filter((v): v is string => !!v))];
  const idsContato = [...new Set(recipients.map((r) => r.stakeholder_id).filter((v): v is string => !!v))];

  const empresas = new Map<string, { name: string | null; sector: string | null; location: string | null }>();
  if (idsEmpresa.length > 0) {
    const { data, error } = await admin
      .from("companies")
      .select("id,name,sector,location")
      .eq("organization_id", orgId)
      .in("id", idsEmpresa);
    // Best-effort: o modelo perde a variavel, o envio continua.
    if (!error) {
      for (const c of data ?? []) empresas.set(c.id as string, c as never);
    }
  }

  const cargos = new Map<string, string | null>();
  if (idsContato.length > 0) {
    const { data, error } = await admin
      .from("stakeholders")
      .select("id,role")
      .eq("organization_id", orgId)
      .in("id", idsContato);
    if (!error) {
      for (const s of data ?? []) cargos.set(s.id as string, (s.role as string | null) ?? null);
    }
  }

  for (const r of recipients) {
    const emp = r.company_id ? empresas.get(r.company_id) : undefined;
    mapa.set(r.id, {
      empresa: emp?.name ?? null,
      segmento: emp?.sector ?? null,
      cidade: emp?.location ?? null,
      cargo: r.stakeholder_id ? cargos.get(r.stakeholder_id) ?? null : null,
    });
  }
  return mapa;
}

async function ensureFreshToken(admin: SupabaseClient, acc: EmailAccount): Promise<EmailAccount> {
  const expires = acc.expires_at ? new Date(acc.expires_at).getTime() : 0;
  if (expires > Date.now() + 30_000 && acc.access_token) return acc;
  if (!acc.refresh_token) throw new RefreshError("No refresh token; reconnect required", true);

  let tokenUrl: string, clientId: string, secret: string;
  if (acc.provider === "gmail") {
    tokenUrl = "https://oauth2.googleapis.com/token";
    clientId = Deno.env.get("GOOGLE_OAUTH_CLIENT_ID") ?? "";
    secret = Deno.env.get("GOOGLE_OAUTH_CLIENT_SECRET") ?? "";
  } else {
    tokenUrl = "https://login.microsoftonline.com/common/oauth2/v2.0/token";
    clientId = Deno.env.get("MS_OAUTH_CLIENT_ID") ?? "";
    secret = Deno.env.get("MS_OAUTH_CLIENT_SECRET") ?? "";
  }
  if (!clientId || !secret) throw new Error(`OAuth credentials not configured for ${acc.provider}`);

  const r = await fetchComPrazo(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: secret,
      refresh_token: acc.refresh_token,
      grant_type: "refresh_token",
    }),
  }, { prazoMs: PRAZOS_MS.oauth });
  const tokens = await r.json();
  if (!r.ok) {
    // Guarda só error/error_description (nunca o corpo bruto): last_error é
    // persistido em email_accounts, e não há garantia contratual de que o
    // provedor OAuth jamais inclua algo mais sensível numa resposta de erro
    // futura — melhor nunca depender disso do que confiar caso a caso.
    const errCode = typeof tokens?.error === "string" ? tokens.error : "unknown_error";
    const errDesc = typeof tokens?.error_description === "string" ? tokens.error_description : "";
    const summary = [errCode, errDesc].filter(Boolean).join(": ").slice(0, 300);
    throw new RefreshError(`Refresh failed: ${summary}`, isFatalRefreshError(tokens));
  }

  const newExpires = new Date(Date.now() + (tokens.expires_in - 60) * 1000).toISOString();
  await admin.from("email_accounts").update({
    access_token: tokens.access_token,
    expires_at: newExpires,
    refresh_token: tokens.refresh_token ?? acc.refresh_token,
  }).eq("id", acc.id);

  return { ...acc, access_token: tokens.access_token, expires_at: newExpires };
}

interface SendMeta {
  providerMessageId: string | null;
  rfc822MessageId: string | null;
  threadId: string | null;
}

function buildRfc822Id(domain: string): string {
  return `<${crypto.randomUUID()}@${domain}>`;
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Envia pelo provedor conectado. Fica fora de `envio.ts` porque o modulo de
 * reserva recebe o envio injetado: em teste o provedor e falso, em producao e
 * este (Gmail/Outlook da conta da organizacao).
 */
async function enviarPeloProvedor(
  acc: EmailAccount,
  to: string,
  subject: string,
  body: string,
  thread: { threadId: string | null; rfc822: string | null } | null,
  htmlBody: string | null,
  linkDescadastro: string | null,
): Promise<MetaDoProvedor> {
  const meta = acc.provider === "gmail"
    ? await sendGmail(acc, to, subject, body, thread, htmlBody, linkDescadastro, acc.email)
    : await sendOutlook(acc, to, subject, body, htmlBody, linkDescadastro);
  return {
    providerMessageId: meta.providerMessageId,
    rfc822MessageId: meta.rfc822MessageId,
    threadId: meta.threadId ?? thread?.threadId ?? null,
  };
}

async function sendGmail(
  acc: EmailAccount,
  to: string,
  subject: string,
  body: string,
  thread?: { threadId: string | null; rfc822: string | null } | null,
  htmlBody?: string | null,
  linkDescadastro?: string | null,
  mailtoDescadastro?: string | null,
): Promise<SendMeta> {
  const fromDomain = acc.email.split("@")[1] || "lux.ai";
  const rfc822Id = buildRfc822Id(fromDomain);
  const fromName = acc.display_name || acc.email;
  const headers = [
    `From: ${fromName} <${acc.email}>`,
    `To: ${to}`,
    `Subject: ${encodeMimeSubject(subject)}`,
    `Message-ID: ${rfc822Id}`,
    `MIME-Version: 1.0`,
    ...(linkDescadastro ? listUnsubscribeHeaders(linkDescadastro, mailtoDescadastro ?? undefined) : []),
  ];
  if (htmlBody) {
    // Multipart alternativo: HTML com tracking + fallback text/plain puro.
    headers.push("Content-Type: multipart/alternative; boundary=\"lux-boundary\"");
    headers.push(`Content-Transfer-Encoding: 8bit`);
    // Encadeamento de follow-ups: referencia a mensagem original.
    if (thread?.rfc822) {
      headers.push(`In-Reply-To: ${thread.rfc822}`);
      headers.push(`References: ${thread.rfc822}`);
    }
    const mime = [
      ...headers,
      ``,
      `--lux-boundary`,
      `Content-Type: text/plain; charset="UTF-8"`,
      `Content-Transfer-Encoding: 8bit`,
      ``,
      body,
      `--lux-boundary`,
      `Content-Type: text/html; charset="UTF-8"`,
      `Content-Transfer-Encoding: 8bit`,
      ``,
      htmlBody,
      `--lux-boundary--`,
      ``,
    ].join("\r\n");

    const payload: Record<string, unknown> = { raw: encodeBase64Url(mime) };
    if (thread?.threadId) payload.threadId = thread.threadId;

    const res = await fetchComPrazo("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${acc.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }, { prazoMs: PRAZOS_MS.envioEmail });
    const data = await res.json();
    if (!res.ok) throw new Error(`Gmail send [${res.status}]: ${JSON.stringify(data)}`);
    return { providerMessageId: data.id ?? null, rfc822MessageId: rfc822Id, threadId: data.threadId ?? null };
  }
  // Fallback: continua enviando apenas texto simples (sem HTML/tracking).
  headers.push(`Content-Type: text/plain; charset="UTF-8"`);
  headers.push(`Content-Transfer-Encoding: 8bit`);
  // Encadeamento de follow-ups: referencia a mensagem original.
  if (thread?.rfc822) {
    headers.push(`In-Reply-To: ${thread.rfc822}`);
    headers.push(`References: ${thread.rfc822}`);
  }
  const mime = [...headers, ``, body].join("\r\n");

  const payload: Record<string, unknown> = { raw: encodeBase64Url(mime) };
  if (thread?.threadId) payload.threadId = thread.threadId;

  const res = await fetchComPrazo("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${acc.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  }, { prazoMs: PRAZOS_MS.envioEmail });
  const data = await res.json();
  if (!res.ok) throw new Error(`Gmail send [${res.status}]: ${JSON.stringify(data)}`);
  return { providerMessageId: data.id ?? null, rfc822MessageId: rfc822Id, threadId: data.threadId ?? null };
}


async function sendOutlook(acc: EmailAccount, to: string, subject: string, body: string, htmlBody?: string | null, linkDescadastro?: string | null): Promise<SendMeta> {
  const res = await fetchComPrazo("https://graph.microsoft.com/v1.0/me/sendMail", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${acc.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: {
        subject,
        body: htmlBody
          ? { contentType: "HTML", content: htmlBody }
          : { contentType: "Text", content: body },
        toRecipients: [{ emailAddress: { address: to } }],
        // RFC 2369/8058: e o botao "Cancelar inscricao" nativo do Gmail/Outlook.
        ...(linkDescadastro
          ? {
            internetMessageHeaders: [
              { name: "List-Unsubscribe", value: `<${linkDescadastro}>` },
              { name: "List-Unsubscribe-Post", value: "List-Unsubscribe=One-Click" },
            ],
          }
          : {}),
      },
      saveToSentItems: true,
    }),
  }, { prazoMs: PRAZOS_MS.envioEmail });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Outlook send [${res.status}]: ${txt}`);
  }
  // sendMail retorna 202 sem corpo; sem IDs de mensagem imediatos.
  return { providerMessageId: null, rfc822MessageId: null, threadId: null };
}

function encodeMimeSubject(subject: string): string {
  // Codifica assunto se contiver caracteres não-ASCII (RFC 2047).
  // eslint-disable-next-line no-control-regex -- intencional: detecta se o assunto é 100% ASCII (0-127)
  if (/^[\x00-\x7F]*$/.test(subject)) return subject;
  return `=?UTF-8?B?${btoa(unescape(encodeURIComponent(subject)))}?=`;
}

function json(req: Request, payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}
