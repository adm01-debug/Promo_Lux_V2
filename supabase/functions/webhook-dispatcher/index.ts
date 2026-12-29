// Picks pending/retrying webhook_deliveries and sends them with HMAC signature.
// Retry policy: ate 5 tentativas, esperando 1min / 5min / 15min / 1h / 6h
// (docs/webhooks.md:109 — etapa 175). Cada destino tem disjuntor proprio
// (etapa 174): host com falha repetida fica de quarentena e para de consumir
// o lote dos outros clientes.

import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { lerTextoComTeto, TETO_RESPOSTA_BYTES } from "../_shared/leitura-com-teto.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { assertSafeOutboundUrl, fetchSemSairParaRedeInterna } from "../_shared/ssrf-guard.ts";
import { adaptarPayload, type PayloadDoEvento } from "./payload-do-destino.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { isTransientFailure, isRateLimited } from "../_shared/retry-classification.ts";
import { webhookCircuitService, webhookRetryDelayMs } from "../_shared/webhook-backoff.ts";
import { checkCircuitBreaker, reportFailure, reportSuccess } from "../_shared/circuit-breaker.ts";
import { corsPara } from "../_shared/cors.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoDisparoWebhook } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";

const MAX_ATTEMPTS = 5;
const BATCH = 25;

async function hmacHex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function nextRetry(attempts: number): Date {
  return new Date(Date.now() + webhookRetryDelayMs(attempts));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });

  // Duas portas: cron (service_role/CRON_SERVICE_KEY) e usuario autenticado com
  // JWT real. A anon key nao serve — ela vai no bundle do front e autorizava
  // qualquer anonimo a disparar webhooks externos.
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const isCron = isCronAuthorized(req);
  let authedUserId: string | null = null;
  if (!isCron) {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
            return respostaDeErro({
        status: 401,
        codigo: "unauthorized",
        mensagem: "unauthorized",
        headers: corsPara(req),
        escopo: "webhook-dispatcher",
      });
    }
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await anonClient.auth.getUser();
    if (!user) {
            return respostaDeErro({
        status: 401,
        codigo: "unauthorized",
        mensagem: "unauthorized",
        headers: corsPara(req),
        escopo: "webhook-dispatcher",
      });
    }
    authedUserId = user.id;
  }

  const supabase = createClient(supabaseUrl, serviceKey);

  // If a single delivery_id is provided, process only it (manual replay) —
  // ainda assim precisa estar pending/retrying e dentro do limite de
  // tentativas: sem isso, replay manual reenviava entregas já concluídas
  // (status='success') ou já esgotadas (attempts>=MAX_ATTEMPTS).
  let deliveryIds: string[] | null = null;
  if (req.method === "POST") {
    const validado = await validarCorpo(req, CorpoDisparoWebhook, {
      escopo: "webhook-dispatcher",
      headers: corsPara(req),
      corpoVazioComoObjeto: true,
    });
    if (!validado.ok) return validado.resposta;
    if (validado.dados.delivery_id) deliveryIds = [validado.dados.delivery_id];
  }

  // Etapa 032 (G12-2): alem de autenticado, o chamador de usuario precisa ser
  // admin da organizacao dona da entrega. O client de service_role acima
  // ignora RLS, entao a policy "Admins replay deliveries"
  // (has_org_role(organization_id, auth.uid(), 'admin')) nao protegia nada
  // aqui: qualquer sessao autenticada reenviava entrega de qualquer
  // organizacao. O agendamento (cron) nao tem usuario e continua processando
  // todas as organizacoes, que e o comportamento correto; disparo em lote por
  // sessao de usuario fica fora, porque o unico chamador de usuario e o replay
  // manual de uma entrega especifica (src/hooks/useWebhooks.ts).
  if (authedUserId) {
    if (!deliveryIds) {
            return respostaDeErro({
        status: 403,
        codigo: "forbidden_bulk_dispatch",
        mensagem: "forbidden_bulk_dispatch",
        headers: corsPara(req),
        escopo: "webhook-dispatcher",
      });
    }
    const { data: alvo, error: alvoErr } = await supabase
      .from("webhook_deliveries")
      .select("organization_id")
      .eq("id", deliveryIds[0])
      .maybeSingle();
    if (alvoErr) {
<<<<<<< HEAD
      return respostaDeErro({
        status: 500, codigo: "consulta_falhou",
        mensagem: "Não foi possível concluir a operação.",
        detalheInterno: alvoErr.message, escopo: "webhook-dispatcher",
      });;
=======
            return respostaDeErro({
        status: 500,
        codigo: "consulta_falhou",
        mensagem: "Falha ao consultar a entrega.",
        headers: corsPara(req),
        detalheInterno: alvoErr,
        escopo: "webhook-dispatcher",
      });
>>>>>>> origin/main
    }
    if (!alvo) {
            return respostaDeErro({
        status: 404,
        codigo: "delivery_not_found",
        mensagem: "delivery_not_found",
        headers: corsPara(req),
        escopo: "webhook-dispatcher",
      });
    }
    const { data: podeReenviar, error: permErr } = await supabase.rpc("has_org_role", {
      _org_id: (alvo as { organization_id: string }).organization_id,
      _user_id: authedUserId,
      _min_role: "admin",
    });
    if (permErr) {
<<<<<<< HEAD
      return respostaDeErro({
        status: 500, codigo: "consulta_falhou",
        mensagem: "Não foi possível concluir a operação.",
        detalheInterno: permErr.message, escopo: "webhook-dispatcher",
      });;
=======
            return respostaDeErro({
        status: 500,
        codigo: "consulta_falhou",
        mensagem: "Falha ao consultar a entrega.",
        headers: corsPara(req),
        detalheInterno: permErr,
        escopo: "webhook-dispatcher",
      });
>>>>>>> origin/main
    }
    if (!podeReenviar) {
            return respostaDeErro({
        status: 403,
        codigo: "forbidden_organization",
        mensagem: "forbidden_organization",
        headers: corsPara(req),
        escopo: "webhook-dispatcher",
      });
    }
  }

  let candidatesQ = supabase
    .from("webhook_deliveries")
    .select("id")
    .in("status", ["pending", "retrying"])
    .lt("attempts", MAX_ATTEMPTS);
  candidatesQ = deliveryIds
    ? candidatesQ.in("id", deliveryIds)
    : candidatesQ.lte("next_retry_at", new Date().toISOString()).limit(BATCH);

  const { data: candidates, error: candErr } = await candidatesQ;
  if (candErr) {
<<<<<<< HEAD
    return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: candErr.message, escopo: "webhook-dispatcher",
    });;
=======
          return respostaDeErro({
        status: 500,
        codigo: "consulta_falhou",
        mensagem: "Falha ao consultar a entrega.",
        headers: corsPara(req),
        detalheInterno: candErr,
        escopo: "webhook-dispatcher",
      });
>>>>>>> origin/main
  }
  const candidateIds = (candidates ?? []).map((c) => c.id as string);

  // Claim atômico: só as linhas que AINDA estiverem pending/retrying no
  // momento exato deste UPDATE são travadas (status='sending'). Uma segunda
  // invocação concorrente (cron sobreposto + replay manual, por exemplo) vai
  // re-checar a mesma condição após esperar o lock da primeira e não vai
  // mais encontrar essas linhas — evita envio duplicado da mesma entrega.
  let deliveries = [];
  if (candidateIds.length > 0) {
    const { data: claimed, error: claimErr } = await supabase
      .from("webhook_deliveries")
      .update({ status: "sending" })
      .in("id", candidateIds)
      .in("status", ["pending", "retrying"])
      .select("*");
    if (claimErr) {
<<<<<<< HEAD
      return respostaDeErro({
        status: 500, codigo: "consulta_falhou",
        mensagem: "Não foi possível concluir a operação.",
        detalheInterno: claimErr.message, escopo: "webhook-dispatcher",
      });;
=======
            return respostaDeErro({
        status: 500,
        codigo: "consulta_falhou",
        mensagem: "Falha ao consultar a entrega.",
        headers: corsPara(req),
        detalheInterno: claimErr,
        escopo: "webhook-dispatcher",
      });
>>>>>>> origin/main
    }
    deliveries = claimed ?? [];
  }

  const results: Array<Record<string, unknown>> = [];

  for (const d of deliveries ?? []) {
    const { data: wh } = await supabase.from("webhooks").select("*").eq("id", d.webhook_id).maybeSingle();
    // Webhook na lixeira (deleted_at) nao pode mais entregar evento da organizacao.
    if (!wh || !wh.active || wh.deleted_at) {
      await supabase.from("webhook_deliveries").update({
        status: "failed", error_message: "Webhook disabled or missing", attempts: d.attempts + 1,
      }).eq("id", d.id);
      results.push({ id: d.id, status: "skipped" });
      continue;
    }

    // Destino de chat recebe o corpo no formato dele (G7); qualquer outro
    // continua recebendo o JSON cru. A assinatura cobre o corpo ENVIADO: quem
    // verifica o HMAC precisa hashear exatamente o que chegou.
    const payloadStr = JSON.stringify(adaptarPayload(wh.url, d.payload as PayloadDoEvento));
    const signature = await hmacHex(wh.secret, payloadStr);
    // A-077: a assinatura antiga cobre so o corpo, entao uma entrega capturada
    // pode ser reenviada mes que vem e passa na verificacao do cliente. A v2
    // assina `<timestamp>.<corpo>`: quem verifica recusa o que estiver fora da
    // janela que escolher (o guia sugere 5 minutos). A v1 continua indo no
    // mesmo request -- quebrar a verificacao de quem ja integrou seria pior.
    const timestampDaAssinatura = Math.floor(Date.now() / 1000).toString();
    const assinaturaV2 = await hmacHex(
      wh.secret,
      `${timestampDaAssinatura}.${payloadStr}`,
    );
    const attempts = d.attempts + 1;

    // SSRF guard: a URL do webhook é fornecida pelo dono do webhook e não é
    // revalidada desde o cadastro. Sem checar de novo aqui, um usuário
    // poderia apontar para http://169.254.169.254/... (metadata da cloud) ou
    // um host interno e usar esta função como proxy para a rede interna do
    // provedor — a checagem roda a cada envio (não só no cadastro) porque o
    // DNS do host pode mudar depois de criado.
    const urlCheck = await assertSafeOutboundUrl(wh.url);
    if (!urlCheck.safe) {
      await supabase.from("webhook_deliveries").update({
        status: "failed",
        attempts,
        error_message: `URL de destino bloqueada (${urlCheck.reason})`,
        next_retry_at: null,
      }).eq("id", d.id);
      results.push({ id: d.id, status: "blocked", reason: urlCheck.reason });
      continue;
    }

    // Etapa 174 (G17-5): disjuntor POR DESTINO, reusando `circuit_breakers`
    // (as mesmas tabelas e o mesmo helper dos workers de raspagem). Sem isso,
    // um cliente com endpoint fora do ar queimava o tempo de invocacao do lote
    // de 25 entregas e atrasava a entrega de todos os outros. Com o disjuntor
    // aberto a entrega volta para a fila SEM consumir tentativa — o destino
    // nao foi tentado — e o proprio helper libera uma sonda quando passa o
    // tempo de recuperacao (`reset_timeout_ms`, 60s por padrao), entao o
    // disjuntor nunca fica aberto para sempre.
    const circuitService = webhookCircuitService(wh.url);
    if (!(await checkCircuitBreaker(supabase, circuitService))) {
      await supabase.from("webhook_deliveries").update({
        status: "retrying",
        next_retry_at: new Date(Date.now() + webhookRetryDelayMs(1)).toISOString(),
        error_message: "Destino em quarentena (disjuntor aberto): nenhuma tentativa consumida",
      }).eq("id", d.id);
      results.push({ id: d.id, status: "circuit_open", service: circuitService });
      continue;
    }

    try {
      const ctrl = new AbortController();
      const timeout = setTimeout(() => ctrl.abort(), 10000);
      // A-007: `fetch` seguia redirecionamento sozinho, entao um host publico
      // do cliente podia responder 302 para a rede interna do provedor e a
      // funcao ia atras — guardando a resposta em `response_body`. Aqui o
      // redirecionamento e manual e cada salto passa pela mesma checagem.
      const saida = await fetchSemSairParaRedeInterna(wh.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Webhook-Event": d.event,
          "X-Webhook-Signature": `sha256=${signature}`,
          "X-Webhook-Timestamp": timestampDaAssinatura,
          "X-Webhook-Signature-V2": `t=${timestampDaAssinatura},v1=${assinaturaV2}`,
          "X-Webhook-Delivery": d.id,
        },
        body: payloadStr,
        signal: ctrl.signal,
      }, { jaVerificada: true });
      clearTimeout(timeout);
      if (!saida.ok) {
        // Destino bloqueado no meio do caminho nao e falha do endereco
        // cadastrado: nao consome o disjuntor e nao adianta retentar.
        await supabase.from("webhook_deliveries").update({
          status: "failed",
          attempts,
          error_message: `Redirecionamento bloqueado (${saida.reason}) em ${saida.hostBloqueado}`,
          next_retry_at: null,
          response_body: null,
        }).eq("id", d.id);
        await supabase.from("webhooks").update({ total_failed: (wh.total_failed ?? 0) + 1 }).eq("id", wh.id);
        results.push({ id: d.id, status: "blocked", reason: saida.reason });
        continue;
      }
      const res = saida.res;
      const text = (await lerTextoComTeto(res, TETO_RESPOSTA_BYTES)).texto;
      const ok = res.status >= 200 && res.status < 300;

      if (ok) {
        await supabase.from("webhook_deliveries").update({
          status: "success", status_code: res.status, response_body: text.slice(0, 2000),
          attempts, delivered_at: new Date().toISOString(), error_message: null, next_retry_at: null,
        }).eq("id", d.id);
        await supabase.from("webhooks").update({
          total_sent: (wh.total_sent ?? 0) + 1, last_triggered_at: new Date().toISOString(),
        }).eq("id", wh.id);
        await reportSuccess(supabase, circuitService);
      } else {
        // 4xx do destino (404 de endereco errado, 401 de segredo trocado) nao
        // melhora com nova tentativa: vai direto para a fila morta com o motivo.
        // 5xx, timeout (408), 425 e 429 continuam sendo retentados.
        const permanente = !isTransientFailure(res.status);
        const isFinal = permanente || attempts >= MAX_ATTEMPTS;
        // 429: o destino pediu calma; espera o dobro do backoff normal.
        const espera = isRateLimited(res.status) ? attempts + 1 : attempts;
        await supabase.from("webhook_deliveries").update({
          status: isFinal ? "failed" : "retrying",
          status_code: res.status,
          response_body: text.slice(0, 2000),
          attempts,
          next_retry_at: isFinal ? null : nextRetry(espera).toISOString(),
          error_message: permanente
            ? `HTTP ${res.status}: o endereco do webhook recusou a entrega (erro definitivo, sem nova tentativa)`
            : `HTTP ${res.status}`,
        }).eq("id", d.id);
        if (isFinal) {
          await supabase.from("webhooks").update({ total_failed: (wh.total_failed ?? 0) + 1 }).eq("id", wh.id);
        }
        // So falha temporaria (5xx/408/425/429) indica destino doente. 4xx
        // definitivo e erro da nossa requisicao ou do cadastro: abrir o
        // disjuntor nesse caso penalizaria um host que esta de pe.
        if (!permanente) await reportFailure(supabase, circuitService);
      }
      results.push({ id: d.id, status: ok ? "success" : "failed", code: res.status });
    } catch (e) {
      const isFinal = attempts >= MAX_ATTEMPTS;
      const msg = e instanceof Error ? e.message : String(e);
      await supabase.from("webhook_deliveries").update({
        status: isFinal ? "failed" : "retrying",
        attempts,
        next_retry_at: isFinal ? null : nextRetry(attempts).toISOString(),
        error_message: msg,
      }).eq("id", d.id);
      if (isFinal) {
        await supabase.from("webhooks").update({ total_failed: (wh.total_failed ?? 0) + 1 }).eq("id", wh.id);
      }
      // Rede, DNS ou tempo esgotado: destino inacessivel, conta no disjuntor.
      await reportFailure(supabase, circuitService);
      results.push({ id: d.id, status: "error", error: msg });
    }
  }

  return new Response(JSON.stringify({ processed: results.length, results }), {
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
});