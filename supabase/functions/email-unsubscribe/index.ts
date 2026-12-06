// Descadastro publico (unsubscribe) — sem JWT, por desenho.
//
// Quem chama e a pessoa que recebeu o e-mail, pelo navegador ou pelo botao
// "Cancelar inscricao" do Gmail (POST automatico do List-Unsubscribe One-Click).
// Por isso a resposta e HTML legivel, nao JSON: mesmo criterio de
// `track-click/index.ts`.
//
// Achado (reverificacao 2026-12-05, item 33): nao existia rota de descadastro;
// a unica forma de parar de receber era alguem da equipe cadastrar a supressao
// a mao na tela. O link e assinado (`_shared/descadastro.ts`), entao so quem
// recebeu o e-mail consegue descadastrar o proprio endereco.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { verifyUnsubscribe } from "../_shared/descadastro.ts";
import { getClientIp } from "../_shared/request-ip.ts";
import { corsPara } from "../_shared/cors.ts";
import { logErro } from "../_shared/log-estruturado.ts";

function pagina(
  req: Request,
  titulo: string,
  mensagem: string,
  status: number,
): Response {
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titulo}</title></head>
<body style="margin:0;background:#f6f7f9;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
<div style="max-width:520px;margin:12vh auto;background:#fff;border-radius:12px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,.08)">
<h1 style="font-size:20px;margin:0 0 12px">${titulo}</h1>
<p style="font-size:15px;line-height:1.6;margin:0">${mensagem}</p>
</div></body></html>`;
  return new Response(html, {
    status,
    headers: { ...corsPara(req), "Content-Type": "text/html; charset=utf-8" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsPara(req) });

  const url = new URL(req.url);
  const recipientId = url.searchParams.get("r");
  const signature = url.searchParams.get("s");
  const issuedAt = url.searchParams.get("t");

  const secret = Deno.env.get("TRACKING_SIGNING_SECRET");
  if (!secret) {
    logErro(
      "email-unsubscribe",
      "segredo de assinatura ausente",
      { motivo: "TRACKING_SIGNING_SECRET" },
      req,
    );
    return pagina(
      req,
      "Indisponivel",
      "O descadastro esta temporariamente indisponivel. Tente novamente mais tarde.",
      503,
    );
  }

  if (!recipientId || !/^[0-9a-f-]{36}$/i.test(recipientId)) {
    return pagina(
      req,
      "Link invalido",
      "Este link de descadastro nao e valido.",
      400,
    );
  }
  if (!(await verifyUnsubscribe(recipientId, signature, secret, issuedAt))) {
    return pagina(
      req,
      "Link invalido",
      "Este link de descadastro expirou ou nao e valido.",
      403,
    );
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: destinatario, error: erroDestinatario } = await supabase
    .from("campaign_recipients")
    .select("id, email, campaign_id, organization_id, campaigns(name)")
    .eq("id", recipientId)
    .maybeSingle();
  if (erroDestinatario) {
    logErro(
      "email-unsubscribe",
      "falha ao ler destinatario",
      { error: erroDestinatario.message },
      req,
    );
    return pagina(
      req,
      "Erro",
      "Nao foi possivel processar o descadastro agora. Tente novamente mais tarde.",
      500,
    );
  }
  if (!destinatario?.email || !destinatario.organization_id) {
    return pagina(
      req,
      "Link invalido",
      "Nao encontramos este destinatario.",
      404,
    );
  }

  // Upsert pelo par (organizacao, e-mail): o indice unico
  // `email_suppressions_organization_id_email_key` garante que nao duplica.
  // Se a linha estiver na lixeira, volta a valer.
  const { error: erroSupressao } = await supabase
    .from("email_suppressions")
    .upsert(
      {
        organization_id: destinatario.organization_id,
        email: destinatario.email,
        reason: "unsubscribe",
        source_campaign_id: destinatario.campaign_id,
        source_recipient_id: destinatario.id,
        notes: "Descadastro pelo link do e-mail (List-Unsubscribe)",
        deleted_at: null,
      },
      { onConflict: "organization_id,email" },
    );
  if (erroSupressao) {
    logErro(
      "email-unsubscribe",
      "falha ao gravar supressao",
      { error: erroSupressao.message },
      req,
    );
    return pagina(
      req,
      "Erro",
      "Nao foi possivel processar o descadastro agora. Tente novamente mais tarde.",
      500,
    );
  }

  // O destinatario sai da sequencia em curso. `skipped` e o status que o
  // dispatch entende como "nao enviar" (`campaign-dispatch` filtra
  // pending/queued). Nao mexe em quem ja recebeu: o historico fica.
  const { error: erroDestino } = await supabase
    .from("campaign_recipients")
    .update({ status: "skipped", next_action_at: null })
    .eq("id", recipientId)
    .in("status", ["pending", "queued"]);
  if (erroDestino) {
    logErro(
      "email-unsubscribe",
      "falha ao pausar destinatario",
      { error: erroDestino.message },
      req,
    );
  }

  // Registro de consentimento: mesma trilha de eventos usada por open/click,
  // para a metrica de campanha e a auditoria LGPD enxergarem a revogacao.
  await supabase.rpc("record_campaign_event", {
    _recipient_id: recipientId,
    _event_type: "unsubscribe",
    _url: null,
    _ip: getClientIp(req),
    _user_agent: req.headers.get("user-agent") ?? null,
  });

  return pagina(
    req,
    "Descadastro concluido",
    "Pronto: este endereco nao recebera mais nossos e-mails.",
    200,
  );
});
