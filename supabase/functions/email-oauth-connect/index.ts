// Inicia OAuth flow Gmail/Outlook — retorna URL de autorização
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { corsPara } from "../_shared/cors.ts";
import { limparDadoPessoal } from "../_shared/dado-pessoal.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoOAuthConnect } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";

const GMAIL_SCOPES = [
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.readonly",
  // Gap G8: a mesma conta que envia o e-mail passa a espelhar o evento da
  // tarefa na agenda. `calendar.events` cobre criar/ler/alterar evento do
  // calendario principal sem dar acesso a compartilhamento/agenda alheia.
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/userinfo.email",
  "openid",
];
const OUTLOOK_SCOPES = [
  "https://graph.microsoft.com/Mail.Send",
  "https://graph.microsoft.com/Mail.Read",
  "https://graph.microsoft.com/Calendars.ReadWrite",
  "openid",
  "email",
  "offline_access",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });

  try {
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) {
      return json(req, { error: "Unauthorized" }, 401);
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { data: userRes, error: cErr } = await supabase.auth.getUser();
    if (cErr || !userRes?.user) return json(req, { error: "Unauthorized" }, 401);
    const userId = userRes.user.id;

    const validado = await validarCorpo(req, CorpoOAuthConnect, {
      escopo: "email-oauth-connect",
      headers: corsPara(req),
    });
    if (!validado.ok) return validado.resposta;
    const { provider, redirect_uri, scope_type, organization_id, dry_run } = validado.dados;
    // Validação básica de redirect_uri
    let redirectParsed: URL | null = null;
    try { redirectParsed = new URL(redirect_uri); } catch { return json(req, { error: "redirect_uri inválido (URL malformada)" }, 400); }
    if (!["https:", "http:"].includes(redirectParsed.protocol)) {
      return json(req, { error: "redirect_uri precisa usar http(s)" }, 400);
    }
    if (redirectParsed.protocol === "http:" && !["localhost", "127.0.0.1"].includes(redirectParsed.hostname)) {
      return json(req, { error: "http só permitido em localhost; use https em produção" }, 400);
    }
    const scopeType: "user" | "organization" = scope_type === "organization" ? "organization" : "user";

    // Resolve organization_id (default org if not provided)
    let orgId: string | null = organization_id ?? null;
    if (!orgId) {
      const { data: defaultOrg } = await supabase.rpc("default_org_for_current_user");
      orgId = (defaultOrg as string | null) ?? null;
    }
    if (!orgId) return json(req, { error: "No organization context" }, 400);

    // If shared mailbox: enforce admin role
    if (scopeType === "organization") {
      const { data: isAdmin, error: roleErr } = await supabase.rpc("has_org_role", {
        _org_id: orgId,
        _user_id: userId,
        _min_role: "admin",
      });
      if (roleErr || !isAdmin) {
        return json(req, { error: "Apenas admins podem conectar caixas compartilhadas" }, 403);
      }
    }

    // State carries: userId.scopeType.orgId.nonce
    const nonce = crypto.randomUUID();
    const state = `${userId}.${scopeType}.${orgId}.${nonce}`;
    const scopes = provider === "gmail" ? GMAIL_SCOPES : OUTLOOK_SCOPES;

    let authUrl: string;
    if (provider === "gmail") {
      const clientId = Deno.env.get("GOOGLE_OAUTH_CLIENT_ID");
      if (!clientId) return json(req, { error: "GOOGLE_OAUTH_CLIENT_ID not configured" }, 500);
      const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      u.searchParams.set("client_id", clientId);
      u.searchParams.set("redirect_uri", redirect_uri);
      u.searchParams.set("response_type", "code");
      u.searchParams.set("access_type", "offline");
      u.searchParams.set("prompt", "consent");
      u.searchParams.set("scope", GMAIL_SCOPES.join(" "));
      u.searchParams.set("state", state);
      authUrl = u.toString();
    } else {
      const clientId = Deno.env.get("MS_OAUTH_CLIENT_ID");
      if (!clientId) return json(req, { error: "MS_OAUTH_CLIENT_ID not configured" }, 500);
      const u = new URL("https://login.microsoftonline.com/common/oauth2/v2.0/authorize");
      u.searchParams.set("client_id", clientId);
      u.searchParams.set("redirect_uri", redirect_uri);
      u.searchParams.set("response_type", "code");
      u.searchParams.set("response_mode", "query");
      u.searchParams.set("scope", OUTLOOK_SCOPES.join(" "));
      u.searchParams.set("state", state);
      authUrl = u.toString();
    }

    if (dry_run) {
      // Modo sandbox: não inicia OAuth real — devolve diagnóstico completo
      return json(req, {
        dry_run: true,
        provider,
        scope_type: scopeType,
        organization_id: orgId,
        redirect_uri,
        redirect_uri_normalized: redirectParsed.toString(),
        scopes,
        client_id_configured: provider === "gmail"
          ? !!Deno.env.get("GOOGLE_OAUTH_CLIENT_ID")
          : !!Deno.env.get("MS_OAUTH_CLIENT_ID"),
        client_secret_configured: provider === "gmail"
          ? !!Deno.env.get("GOOGLE_OAUTH_CLIENT_SECRET")
          : !!Deno.env.get("MS_OAUTH_CLIENT_SECRET"),
        auth_url_preview: authUrl,
        warnings: buildWarnings(redirectParsed, provider),
      });
    }

    // Etapa 164 (achado G18-4): o nonce era gerado e jogado fora — o callback
    // so comparava `stateParts[0] === userId`, valor que quem monta o link
    // escolhe. Agora ele fica guardado com o dono, o provedor, o escopo e um
    // prazo de 10 minutos; o callback exige que exista, seja do usuario
    // autenticado e esteja no prazo, e o apaga ao usar (uso unico).
    //
    // Gravado com service_role de proposito: a tabela nao tem policy nenhuma,
    // ninguem alem das edge functions a le ou escreve.
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    // Tentativa abandonada nao fica para sempre: limpa as vencidas deste usuario.
    await admin
      .from("oauth_state_nonces")
      .delete()
      .eq("user_id", userId)
      .lt("expires_at", new Date().toISOString());

    const { error: nonceErr } = await admin.from("oauth_state_nonces").insert({
      nonce,
      user_id: userId,
      provider,
      scope_type: scopeType,
      organization_id: orgId,
    });
    if (nonceErr) {
      // E178: o erro do banco pode citar o e-mail da caixa conectada.
      logErro("email-oauth-connect", "nonce_falhou", { detalheInterno: limparDadoPessoal(String((nonceErr as Error)?.message ?? nonceErr)) }, req);
      return json(req, { error: "Não foi possível iniciar a conexão. Tente novamente." }, 500);
    }

    return json(req, { url: authUrl, state });
  } catch (e) {
    logErro("email-oauth-connect", "consulta_falhou", { detalheInterno: limparDadoPessoal(e instanceof Error ? e.message : String(e)) }, req);
    return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: e instanceof Error ? e.message : "Unknown error", escopo: "email-oauth-connect",
    });
  }
});

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

function buildWarnings(u: URL, provider: "gmail" | "outlook"): string[] {
  const w: string[] = [];
  if (u.protocol === "http:") w.push("Usando http — apenas válido localmente.");
  if (u.hostname.includes("lovable.app") && provider === "gmail") {
    w.push("Domínio *.lovable.app precisa estar autorizado no Google Cloud Console como Authorized redirect URI.");
  }
  if (u.hostname.includes("lovable.app") && provider === "outlook") {
    w.push("Domínio *.lovable.app precisa estar autorizado no Azure App Registration como Redirect URI (tipo Web).");
  }
  if (u.search) w.push("redirect_uri contém query string — alguns provedores rejeitam.");
  if (u.hash) w.push("redirect_uri contém hash — provedores OAuth ignoram fragmentos.");
  return w;
}