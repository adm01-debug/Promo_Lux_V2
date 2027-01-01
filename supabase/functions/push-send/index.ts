// Envio de Web Push (G11).
//
// Duas portas de entrada:
//   1. Interna (cron/worker): auth por `isCronAuthorized`; aceita
//      { organization_id, user_ids?, title, body, url, tag } e entrega para as
//      assinaturas daquela organização (ou só dos usuarios citados).
//   2. Usuario autenticado: so consegue enviar para SI MESMO — e o modo usado
//      pelo botao "enviar notificacao de teste" do painel de configuracoes.
//
// Assinatura morta (HTTP 404/410) e apagada de `push_subscriptions`: o navegador
// descartou aquela inscricao e mante-la so geraria erro em todo envio futuro.
//
// As chaves VAPID vem de secrets (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
// `VAPID_SUBJECT`). Sem elas a funcao responde 503 explicando o que falta — ela
// nao finge sucesso.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import webpush from "npm:web-push@3.6.7";
import { validarCorpo } from "../_shared/contrato.ts";
import { corsPara } from "../_shared/cors.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { CorpoEnvioPush } from "./schema.ts";
import { resolverOrganizacaoAtiva } from "../_shared/organizacao-ativa.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";

interface Assinatura {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

function json(status: number, payload: unknown, req: Request): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

function chavesVapid(): {
  publica: string;
  privada: string;
  assunto: string;
} | null {
  const publica = Deno.env.get("VAPID_PUBLIC_KEY")?.trim();
  const privada = Deno.env.get("VAPID_PRIVATE_KEY")?.trim();
  const assunto = Deno.env.get("VAPID_SUBJECT")?.trim();
  if (!publica || !privada || !assunto) return null;
  return { publica, privada, assunto };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") return json(405, { error: "Use POST." }, req);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  const r = await validarCorpo(req, CorpoEnvioPush, {
    escopo: "push-send",
    headers: corsPara(req),
  });
  if (!r.ok) return r.resposta;
  const corpo = r.dados;

  const titulo = corpo.title;
  const texto = corpo.body;

  let organizationId = corpo.organization_id ?? null;
  let userIds = corpo.user_ids ?? null;
  let origem: "cron" | "usuario" = "cron";

  if (!isCronAuthorized(req, { allowAnon: false })) {
    origem = "usuario";
    const jwt = (req.headers.get("Authorization") ?? "")
      .replace(/^Bearer\s+/i, "")
      .trim();
    if (!jwt) return json(401, { error: "Credencial ausente." }, req);
    const { data: usuario, error } = await admin.auth.getUser(jwt);
    if (error || !usuario?.user)
      return json(401, { error: "Sessao invalida." }, req);
    userIds = [usuario.user.id];
    // E015: org ativa informada no corpo, vinculo conferido pelo helper; so
    // sem parametro cai na padrao do usuario (antes pegava o primeiro vinculo
    // da tabela, que podia ser a org errada).
    const orgAtiva = await resolverOrganizacaoAtiva(
      admin,
      usuario.user.id,
      organizationId,
    );
    if (!orgAtiva.ok) {
      return json(
        403,
        { error: orgAtiva.erro, detail: orgAtiva.mensagem },
        req,
      );
    }
    organizationId = orgAtiva.organizationId;
  }

  if (!organizationId)
    return json(400, { error: "organization_id obrigatorio." }, req);

  const vapid = chavesVapid();
  if (!vapid) {
    return json(
      503,
      {
        error: "Push nao configurado.",
        detalhe:
          "Defina os secrets VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e VAPID_SUBJECT.",
      },
      req,
    );
  }
  webpush.setVapidDetails(vapid.assunto, vapid.publica, vapid.privada);

  let consulta = admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("organization_id", organizationId);
  if (userIds && userIds.length > 0) consulta = consulta.in("user_id", userIds);

  const { data: assinaturas, error: erroLeitura } = await consulta;
  if (erroLeitura)
    logErro(
      "push-send",
      "consulta_falhou",
      { detalheInterno: erroLeitura.message },
      req,
    );
  if (erroLeitura)
    respostaDeErro({
      status: 500,
      codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: erroLeitura.message,
      escopo: "push-send",
    });

  const lista = (assinaturas ?? []) as Assinatura[];
  const payload = JSON.stringify({
    title: titulo,
    body: texto,
    url: corpo.url ?? "/",
    tag: corpo.tag ?? "lux-ia",
  });

  let entregues = 0;
  const removidas: string[] = [];
  const falhas: string[] = [];

  for (const assinatura of lista) {
    try {
      await webpush.sendNotification(
        {
          endpoint: assinatura.endpoint,
          keys: { p256dh: assinatura.p256dh, auth: assinatura.auth },
        },
        payload,
        { TTL: 3600 },
      );
      entregues += 1;
      await admin
        .from("push_subscriptions")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", assinatura.id);
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode ?? 0;
      if (status === 404 || status === 410) {
        await admin.from("push_subscriptions").delete().eq("id", assinatura.id);
        removidas.push(assinatura.id);
      } else {
        falhas.push(`${assinatura.id}: ${(e as Error).message}`);
      }
    }
  }

  return json(
    200,
    {
      origem,
      assinaturas: lista.length,
      entregues,
      removidas: removidas.length,
      falhas,
    },
    req,
  );
});
