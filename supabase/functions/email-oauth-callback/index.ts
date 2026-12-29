// Troca code -> tokens, busca email do usuário e persiste em email_accounts
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { corsPara } from "../_shared/cors.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoCallbackOAuth } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });

  try {
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) return json(req, { error: "Unauthorized" }, 401);
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { data: userRes, error: cErr } = await userClient.auth.getUser();
    if (cErr || !userRes?.user) return json(req, { error: "Unauthorized" }, 401);
    const userId = userRes.user.id;

    const validado = await validarCorpo(req, CorpoCallbackOAuth, {
      escopo: "email-oauth-callback",
      headers: corsPara(req),
    });
    if (!validado.ok) return validado.resposta;
    const { provider, code, redirect_uri, state } = validado.dados;

    // Parse state: userId.scopeType.orgId.nonce
    const stateParts = state.split(".");
    const stateUserId = stateParts[0];
    const nonce = stateParts[3] ?? "";
    if (!stateUserId || stateUserId !== userId || !nonce) {
      return json(req, { error: "State mismatch" }, 400);
    }

    // Persiste com service role para garantir gravação dos tokens
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Etapa 164 (achado G18-4): antes daqui so se comparava `stateParts[0]`
    // com o usuario logado — e o `state` inteiro vem de quem monta o link, de
    // modo que a protecao contra conectar a caixa errada era decorativa. O
    // DELETE abaixo E a validacao: linha nenhuma de volta significa nonce
    // inexistente, de outro usuario, vencido (10 min) ou JA USADO. Como o
    // DELETE e atomico, o uso unico vale tambem para dois retornos simultaneos.
    const { data: consumido, error: nonceErr } = await admin
      .from("oauth_state_nonces")
      .delete()
      .eq("nonce", nonce)
      .eq("user_id", userId)
      .gt("expires_at", new Date().toISOString())
      .select("provider, scope_type, organization_id")
      .maybeSingle();
    if (nonceErr) {
      logErro("email-oauth-callback", "nonce_invalido", { motivo: nonceErr instanceof Error ? nonceErr.message : String(nonceErr) });
      return json(req, { error: "Não foi possível concluir a conexão. Tente novamente." }, 500);
    }
    if (!consumido) {
      return json(req, { error: "State inválido, expirado ou já utilizado" }, 400);
    }
    if (consumido.provider !== provider) {
      return json(req, { error: "State mismatch" }, 400);
    }

    // Escopo e organização vêm da linha guardada no início do fluxo, não do
    // texto do `state`: é o servidor que decide o que foi autorizado.
    const scopeType: "user" | "organization" =
      consumido.scope_type === "organization" ? "organization" : "user";

    // Resolve org id
    let orgId = (consumido.organization_id as string | null) ?? null;
    if (!orgId) {
      const { data: defaultOrg } = await userClient.rpc("default_org_for_current_user");
      orgId = (defaultOrg as string | null) ?? null;
    }
    if (!orgId) return json(req, { error: "No organization context" }, 400);

    // Re-check admin if shared
    if (scopeType === "organization") {
      const { data: isAdmin } = await userClient.rpc("has_org_role", {
        _org_id: orgId,
        _user_id: userId,
        _min_role: "admin",
      });
      if (!isAdmin) return json(req, { error: "Apenas admins podem conectar caixas compartilhadas" }, 403);
    }

    // Troca code por tokens
    let tokens: { access_token: string; refresh_token?: string; expires_in: number; scope?: string };
    let email = "";
    let displayName = "";

    if (provider === "gmail") {
      const clientId = Deno.env.get("GOOGLE_OAUTH_CLIENT_ID");
      const secret = Deno.env.get("GOOGLE_OAUTH_CLIENT_SECRET");
      if (!clientId || !secret) return json(req, { error: "Google OAuth not configured" }, 500);
      const r = await fetchComPrazo("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code, client_id: clientId, client_secret: secret, redirect_uri, grant_type: "authorization_code" }),
      }, { prazoMs: PRAZOS_MS.oauth });
      tokens = await r.json();
      if (!r.ok) return json(req, { error: "Token exchange failed", details: tokens }, 400);

      const profileRes = await fetchComPrazo("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }, { prazoMs: PRAZOS_MS.oauth });
      const profile = await profileRes.json();
      email = profile.email; displayName = profile.name ?? "";
    } else {
      const clientId = Deno.env.get("MS_OAUTH_CLIENT_ID");
      const secret = Deno.env.get("MS_OAUTH_CLIENT_SECRET");
      if (!clientId || !secret) return json(req, { error: "Microsoft OAuth not configured" }, 500);
      const r = await fetchComPrazo("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code, client_id: clientId, client_secret: secret, redirect_uri, grant_type: "authorization_code" }),
      }, { prazoMs: PRAZOS_MS.oauth });
      tokens = await r.json();
      if (!r.ok) return json(req, { error: "Token exchange failed", details: tokens }, 400);

      const profileRes = await fetchComPrazo("https://graph.microsoft.com/v1.0/me", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }, { prazoMs: PRAZOS_MS.oauth });
      const profile = await profileRes.json();
      email = profile.mail || profile.userPrincipalName;
      displayName = profile.displayName ?? "";
    }

    if (!email) return json(req, { error: "Could not retrieve email" }, 400);

    const expiresAt = new Date(Date.now() + (tokens.expires_in - 60) * 1000).toISOString();

    // Match existing row by (organization_id, provider, email, scope_type) to avoid cross-scope collisions
    const { data: existing } = await admin
      .from("email_accounts")
      .select("id")
      .eq("organization_id", orgId)
      .eq("provider", provider)
      .eq("email", email)
      .eq("scope_type", scopeType)
      .maybeSingle();

    const payload = {
      user_id: userId,
      organization_id: orgId,
      scope_type: scopeType,
      provider,
      email,
      display_name: displayName,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token ?? null,
      expires_at: expiresAt,
      scope: tokens.scope ?? null,
      active: true,
      last_error: null,
    };

    const { data, error } = existing
      ? await admin.from("email_accounts").update(payload).eq("id", existing.id).select().single()
      : await admin.from("email_accounts").insert(payload).select().single();

    if (error) respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: error.message, escopo: "email-oauth-callback",
    });
    return json(req, { account: { id: data.id, email: data.email, provider: data.provider, scope_type: data.scope_type } });
  } catch (e) {
    logErro("email-oauth-callback", "callback_falhou", { motivo: e instanceof Error ? e.message : String(e) });
    return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: e instanceof Error ? e.message : "Unknown error", escopo: "email-oauth-callback",
    });
  }
});

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}