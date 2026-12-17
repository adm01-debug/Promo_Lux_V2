// Redirect 302 com tracking de click — público, sem JWT
//
// Etapa 179 / A-079: esta função fica FORA do formato único de erro de
// `_shared/erro-resposta.ts`, de propósito. Quem a chama é o navegador do
// destinatário do e-mail, clicando num link; o corpo da resposta é lido por uma
// pessoa, não por um programa (`_shared/tracking-links.ts:42` monta a URL e
// nenhum código em `src/` consome esta resposta). Trocar "Invalid URL" por
// `{"error":…}` mostraria JSON cru na tela de quem clicou. O que estava errado
// não era o formato: era devolver texto cru em inglês, sem dizer o que fazer.
// Agora a pessoa recebe uma página em português (`_shared/pagina-de-link-invalido.ts`).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { verifyTrackingParams } from "../_shared/tracking-signature.ts";
import { getClientIp } from "../_shared/request-ip.ts";
import { corsPara } from "../_shared/cors.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { respostaDeLinkInvalido } from "../_shared/pagina-de-link-invalido.ts";

// Etapa 163: limite de frequencia por assinatura. O mesmo link clicado varias
// vezes em seguida (duplo clique, prefetch do cliente de email, reenvio do
// navegador) conta UM clique por janela; o redirect continua acontecendo
// sempre, so a metrica para de inflar.
const CLICK_THROTTLE_MS = 60_000;

function isSafeUrl(u: string): boolean {
  try {
    const parsed = new URL(u);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });

  const url = new URL(req.url);
  const recipientId = url.searchParams.get("r");
  const target = url.searchParams.get("u");
  const signature = url.searchParams.get("s");
  // `t` e a data de emissao assinada. Link sem `t` e do formato antigo (email
  // ja enviado) e segue aceito na janela de transicao.
  const issuedAt = url.searchParams.get("t");

  if (!target || !isSafeUrl(target)) {
    return respostaDeLinkInvalido("url_invalida", corsPara(req));
  }

  if (!recipientId || !/^[0-9a-f-]{36}$/i.test(recipientId)) {
    return respostaDeLinkInvalido("destinatario_invalido", corsPara(req));
  }

  // Sem vínculo criptográfico entre `r` e `u`, este endpoint público era um
  // open redirect: qualquer um podia montar um link que aparenta vir do
  // domínio confiável do projeto e redireciona para um site de phishing.
  // A assinatura garante que o link só é aceito se foi emitido por quem
  // conhece o segredo do servidor (ver _shared/tracking-signature.ts).
  const secret = Deno.env.get("TRACKING_SIGNING_SECRET");
  if (!secret) {
    logErro("track-click", "TRACKING_SIGNING_SECRET nao configurado", {}, req);
    return respostaDeLinkInvalido("sem_configuracao", corsPara(req));
  }
  if (!(await verifyTrackingParams(recipientId, target, signature, secret, issuedAt))) {
    return respostaDeLinkInvalido("assinatura_invalida", corsPara(req));
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const ip = getClientIp(req);
    const ua = req.headers.get("user-agent") ?? null;

    const { data: recente } = await supabase
      .from("campaign_events")
      .select("id")
      .eq("recipient_id", recipientId)
      .eq("event_type", "click")
      .eq("url", target)
      .gte("occurred_at", new Date(Date.now() - CLICK_THROTTLE_MS).toISOString())
      .limit(1)
      .maybeSingle();

    if (!recente) {
      await supabase.rpc("record_campaign_event", {
        _recipient_id: recipientId,
        _event_type: "click",
        _url: target,
        _ip: ip,
        _ua: ua,
      });
    }
  } catch (e) {
    logErro("track-click", "falha ao registrar clique", { error: e instanceof Error ? e.message : String(e) }, req);
  }

  return new Response(null, {
    status: 302,
    headers: { ...corsPara(req), Location: target, "Cache-Control": "no-store" },
  });
});