// Polling de respostas Gmail/Outlook — chamado por cron a cada 5 min e,
// manualmente, pelo painel de integrações (A-086).
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { corsPara } from "../_shared/cors.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoPollReplies } from "./schema.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { autorizarCronOuUsuario } from "../_shared/acesso-cron-ou-admin.ts";
import { podeSincronizarConta } from "../_shared/permissao-conta-email.ts";

interface EmailAccount {
  id: string; user_id: string; provider: "gmail" | "outlook"; email: string;
  access_token: string | null; refresh_token: string | null; expires_at: string | null;
  history_id: string | null; delta_link: string | null; last_polled_at: string | null;
  scope_type: "user" | "organization"; organization_id: string | null;
  reconnect_attempts: number; reconnect_next_at: string | null;
  reconnect_max_attempts: number; reconnect_base_delay_seconds: number;
  reconnect_required: boolean;
}

/**
 * Erro fatal de refresh: o servidor OAuth indicou que o refresh_token foi
 * revogado/expirou definitivamente. Não adianta tentar de novo — marcamos
 * `reconnect_required = true` e o usuário precisa refazer o consentimento.
 * Cobre `invalid_grant` (Google) e códigos AADSTS típicos da Microsoft.
 */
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
  const respostaJson = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsPara(req), "Content-Type": "application/json" } });

  // A-086: antes o gate era só `isCronAuthorized`, e o botão "sincronizar
  // respostas" do painel de integrações — que chama esta rota com o JWT de quem
  // clicou — recebia 401 em 100% dos cliques. Agora o agendador continua
  // entrando pelo mesmo caminho e uma pessoa entra pelo JWT, desde que mande
  // `account_id` de uma conta que ela pode sincronizar.
  const clienteDoUsuario = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "",
    {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
      auth: { persistSession: false },
    },
  );
  const acesso = await autorizarCronOuUsuario({
    ehCron: () => isCronAuthorized(req),
    usuarioDoToken: async () => {
      const { data, error } = await clienteDoUsuario.auth.getUser();
      return error || !data?.user ? null : { id: data.user.id };
    },
  });
  if (acesso.tipo === "negado") {
    return respostaJson(acesso.status, { ok: false, error: acesso.erro });
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Filtros opcionais por body (manual trigger). O cron sem body processa
  // todos os escopos, mas cada conta é polled isoladamente por id — nunca
  // há cross-update entre escopos.
  let accountFilter: string | null = null;
  let scopeFilter: "user" | "organization" | null = null;
  // `force_retry` ignora o gate de backoff — usado logo após reconexão manual.
  let forceRetry = false;
  // E503: o agendador é identificado pela credencial e cada conta é filtrada
  // por id; o corpo é lido mesmo quando quem chama é o cron, para a validação
  // (schema `CorpoPollReplies`) valer nos dois caminhos.
  {
    if (req.method === "POST") {
      // `POST` sem corpo e chamada valida: e assim que o agendador pede o
      // polling de todas as contas ativas.
      const validado = await validarCorpo(req, CorpoPollReplies, {
        escopo: "email-poll-replies",
        headers: corsPara(req),
        corpoVazioComoObjeto: true,
      });
      if (!validado.ok) return validado.resposta;
      const body = validado.dados;
      accountFilter = body.account_id ?? null;
      const s = body.scope_type;
      if (s === "user" || s === "organization") scopeFilter = s;
      forceRetry = body.force_retry === true;
    }
  }

  // Chamada por pessoa: precisa dizer qual conta, e a conta precisa ser dela
  // (ou da organização que ela administra). Sem isso, qualquer membro pediria o
  // polling da caixa corporativa inteira.
  if (acesso.tipo === "usuario") {
    if (!accountFilter) {
      return respostaJson(400, { ok: false, error: "account_id_obrigatorio" });
    }
    const { data: conta } = await clienteDoUsuario
      .from("email_accounts")
      .select("id, scope_type, user_id, organization_id")
      .eq("id", accountFilter)
      .maybeSingle();
    const orgsAdmin = conta?.organization_id
      ? ((await clienteDoUsuario
          .from("organization_members")
          .select("organization_id")
          .eq("user_id", acesso.userId)
          .eq("role", "admin")).data ?? []).map((r) => r.organization_id as string)
      : [];
    const permissao = podeSincronizarConta(
      conta as { id: string; scope_type: string | null; user_id: string | null; organization_id: string | null } | null,
      acesso.userId,
      orgsAdmin,
    );
    if (!permissao.permitido) {
      return respostaJson(403, { ok: false, error: permissao.erro });
    }
  }

  // Conta na lixeira (deleted_at) nao pode continuar sendo sincronizada.
  let query = admin.from("email_accounts").select("*").eq("active", true).is("deleted_at", null);
  if (accountFilter) query = query.eq("id", accountFilter);
  if (scopeFilter) query = query.eq("scope_type", scopeFilter);
  const { data: accounts, error } = await query;
  if (error) {
    return respostaDeErro({
      status: 500,
      codigo: "consulta_falhou",
      mensagem: "Falha ao carregar as contas de e-mail.",
      headers: corsPara(req),
      detalheInterno: error,
      escopo: "email-poll-replies",
    });
  }

  const results: Record<string, unknown>[] = [];
  for (const acc of (accounts ?? []) as EmailAccount[]) {
    const startedAt = Date.now();
    // Helper para registrar uma linha no histórico de sync. Falhas no log
    // não devem derrubar o ciclo de polling — capturamos e seguimos.
    const logSync = async (entry: Record<string, unknown>) => {
      try {
        await admin.from("email_sync_log").insert({
          email_account_id: acc.id,
          organization_id: acc.organization_id ?? null,
          scope_type: acc.scope_type,
          provider: acc.provider,
          duration_ms: Date.now() - startedAt,
          ...entry,
        });
      } catch (logErr) {
        logErro("email-poll-replies", "log_sync_falhou", { motivo: logErr instanceof Error ? logErr.message : String(logErr) });
      }
    };

    // Defesa em profundidade: ignora linhas com scope_type inválido ou
    // organization scope sem organization_id.
    if (acc.scope_type !== "user" && acc.scope_type !== "organization") {
      results.push({ account: acc.email, skipped: "invalid scope_type", scope_type: acc.scope_type });
      await logSync({ status: "skipped", skipped_reason: `invalid scope_type: ${acc.scope_type}` });
      continue;
    }
    if (acc.scope_type === "organization" && !acc.organization_id) {
      results.push({ account: acc.email, skipped: "org scope without organization_id" });
      await logSync({ status: "skipped", skipped_reason: "org scope without organization_id" });
      continue;
    }

    // Conta marcada como precisando de reconexão manual — pula até alguém
    // reconectar via UI (que zera os flags).
    if (acc.reconnect_required) {
      results.push({ account: acc.email, skipped: "reconnect_required" });
      await logSync({ status: "skipped", skipped_reason: "reconnect_required", reconnect_required: true });
      continue;
    }

    // Backoff: respeita reconnect_next_at salvo se for retry forçado.
    if (
      !forceRetry &&
      acc.reconnect_next_at &&
      new Date(acc.reconnect_next_at).getTime() > Date.now()
    ) {
      results.push({
        account: acc.email,
        skipped: "backoff",
        retry_at: acc.reconnect_next_at,
        attempts: acc.reconnect_attempts,
      });
      await logSync({
        status: "skipped",
        skipped_reason: "backoff",
        attempt: acc.reconnect_attempts,
        max_attempts: acc.reconnect_max_attempts,
        next_retry_at: acc.reconnect_next_at,
      });
      continue;
    }

    try {
      const fresh = await ensureFreshToken(admin, acc);
      const res = fresh.provider === "gmail"
        ? await pollGmail(admin, fresh)
        : await pollOutlook(admin, fresh);
      // Sucesso: limpa estado de retry pendente. Update escopo-safe via
      // (id, scope_type) impede sobrescrita se o escopo mudou no meio do poll.
      await admin.from("email_accounts")
        .update({
          last_polled_at: new Date().toISOString(),
          last_error: null,
          reconnect_attempts: 0,
          reconnect_next_at: null,
          reconnect_required: false,
          reconnect_last_error: null,
        })
        .eq("id", acc.id)
        .eq("scope_type", acc.scope_type);
      results.push({ account: acc.email, scope_type: acc.scope_type, ...res });
      await logSync({
        status: "success",
        scanned: (res as { scanned?: number }).scanned ?? null,
        inserted: (res as { inserted?: number }).inserted ?? null,
        attempt: 0,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      logErro("email-poll-replies", "conta_falhou", { motivo: msg instanceof Error ? msg.message : String(msg), conta: acc.email });

      if (e instanceof RefreshError) {
        const nextAttempts = acc.reconnect_attempts + 1;
        const reachedLimit = nextAttempts >= acc.reconnect_max_attempts;
        const requireManual = e.fatal || reachedLimit;

        // Backoff exponencial com teto de 24h: base * 2^(attempt-1).
        const baseSec = Math.max(60, acc.reconnect_base_delay_seconds);
        const delaySec = Math.min(
          24 * 3600,
          baseSec * Math.pow(2, Math.max(0, nextAttempts - 1)),
        );
        const nextAt = requireManual
          ? null
          : new Date(Date.now() + delaySec * 1000).toISOString();

        await admin.from("email_accounts")
          .update({
            last_polled_at: new Date().toISOString(),
            last_error: msg,
            reconnect_attempts: nextAttempts,
            reconnect_next_at: nextAt,
            reconnect_required: requireManual,
            reconnect_last_error: msg,
          })
          .eq("id", acc.id)
          .eq("scope_type", acc.scope_type);

        results.push({
          account: acc.email,
          scope_type: acc.scope_type,
          error: msg,
          refresh_failure: true,
          fatal: e.fatal,
          attempts: nextAttempts,
          max_attempts: acc.reconnect_max_attempts,
          retry_at: nextAt,
          reconnect_required: requireManual,
        });
        await logSync({
          status: "refresh_failed",
          error_message: msg,
          attempt: nextAttempts,
          max_attempts: acc.reconnect_max_attempts,
          next_retry_at: nextAt,
          reconnect_required: requireManual,
          fatal: e.fatal,
        });
      } else {
        // Erro não relacionado a refresh: só atualiza last_error.
        await admin.from("email_accounts")
          .update({ last_polled_at: new Date().toISOString(), last_error: msg })
          .eq("id", acc.id)
          .eq("scope_type", acc.scope_type);
        results.push({ account: acc.email, scope_type: acc.scope_type, error: msg });
        await logSync({ status: "error", error_message: msg });
      }
    }
  }

  return json(req, { processed: results.length, results });
});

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
    body: new URLSearchParams({ client_id: clientId, client_secret: secret, refresh_token: acc.refresh_token, grant_type: "refresh_token" }),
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
  })
    .eq("id", acc.id)
    .eq("scope_type", acc.scope_type);

  return { ...acc, access_token: tokens.access_token, expires_at: newExpires };
}

async function pollGmail(admin: SupabaseClient, acc: EmailAccount) {
  // Busca mensagens recebidas após last_polled_at (fallback: últimas 24h)
  const since = acc.last_polled_at ? Math.floor(new Date(acc.last_polled_at).getTime() / 1000) : Math.floor((Date.now() - 86400_000) / 1000);
  const q = encodeURIComponent(`in:inbox after:${since}`);
  const listRes = await fetchComPrazo(`https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${q}&maxResults=50`, {
    headers: { Authorization: `Bearer ${acc.access_token}` },
  }, { prazoMs: PRAZOS_MS.leituraEmail });
  const list = await listRes.json();
  if (!listRes.ok) throw new Error(`Gmail list: ${JSON.stringify(list)}`);

  let inserted = 0, scanned = 0;
  for (const m of list.messages ?? []) {
    scanned++;
    const msgRes = await fetchComPrazo(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=In-Reply-To&metadataHeaders=References&metadataHeaders=Date`, {
      headers: { Authorization: `Bearer ${acc.access_token}` },
    }, { prazoMs: PRAZOS_MS.leituraEmail });
    const msg = await msgRes.json();
    if (!msgRes.ok) continue;

    const headers = (msg.payload?.headers ?? []) as Array<{ name: string; value: string }>;
    const get = (n: string) => headers.find(h => h.name.toLowerCase() === n.toLowerCase())?.value ?? null;
    const inReplyTo = normalizeMsgId(get("In-Reply-To") || (get("References") ?? "").split(/\s+/).pop() || null);
    if (!inReplyTo) continue; // Não é reply

    const fromHeader = get("From") ?? "";
    const { email: fromEmail, name: fromName } = parseFromHeader(fromHeader);

    const { data } = await admin.rpc("record_campaign_reply", {
      _provider: "gmail",
      _provider_message_id: msg.id,
      _thread_id: msg.threadId,
      _in_reply_to: inReplyTo,
      _from_email: fromEmail,
      _from_name: fromName,
      _subject: get("Subject"),
      _snippet: msg.snippet ?? null,
      _body: null,
      _received_at: new Date(parseInt(msg.internalDate ?? "0")).toISOString(),
      _email_account_id: acc.id,
    });
    if (data) inserted++;
  }
  return { scanned, inserted };
}

async function pollOutlook(admin: SupabaseClient, acc: EmailAccount) {
  const since = acc.last_polled_at ?? new Date(Date.now() - 86400_000).toISOString();
  const filter = encodeURIComponent(`receivedDateTime ge ${since}`);
  const url = `https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages?$filter=${filter}&$top=50&$select=id,conversationId,subject,from,receivedDateTime,bodyPreview,internetMessageHeaders,internetMessageId&$orderby=receivedDateTime desc`;
  const r = await fetchComPrazo(url, { headers: { Authorization: `Bearer ${acc.access_token}` } }, { prazoMs: PRAZOS_MS.leituraEmail });
  const data = await r.json();
  if (!r.ok) throw new Error(`Outlook list: ${JSON.stringify(data)}`);

  let inserted = 0, scanned = 0;
  for (const msg of data.value ?? []) {
    scanned++;
    const headers = (msg.internetMessageHeaders ?? []) as Array<{ name: string; value: string }>;
    const inReplyToRaw = headers.find(h => h.name.toLowerCase() === "in-reply-to")?.value
      ?? (headers.find(h => h.name.toLowerCase() === "references")?.value ?? "").split(/\s+/).pop() ?? null;
    const inReplyTo = normalizeMsgId(inReplyToRaw);
    if (!inReplyTo) continue;

    const { data: reply } = await admin.rpc("record_campaign_reply", {
      _provider: "outlook",
      _provider_message_id: msg.id,
      _thread_id: msg.conversationId,
      _in_reply_to: inReplyTo,
      _from_email: msg.from?.emailAddress?.address ?? null,
      _from_name: msg.from?.emailAddress?.name ?? null,
      _subject: msg.subject ?? null,
      _snippet: msg.bodyPreview ?? null,
      _body: null,
      _received_at: msg.receivedDateTime,
      _email_account_id: acc.id,
    });
    if (reply) inserted++;
  }
  return { scanned, inserted };
}

function normalizeMsgId(v: string | null): string | null {
  if (!v) return null;
  const m = v.match(/<([^>]+)>/);
  return m ? m[1] : v.trim().replace(/^<|>$/g, "");
}

function parseFromHeader(s: string): { email: string | null; name: string | null } {
  const m = s.match(/^\s*(?:"?([^"<]*?)"?\s*)?<([^>]+)>\s*$/);
  if (m) return { name: (m[1] ?? "").trim() || null, email: m[2].trim() };
  return { name: null, email: s.trim() || null };
}

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}