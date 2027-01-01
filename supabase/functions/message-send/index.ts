import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { logEstruturado, type LogLevel } from "../_shared/log-estruturado.ts";
import { CABECALHOS_SDK } from "../_shared/cors.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoSchema, LIMITE_TEXTO_WHATSAPP } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { resolverOrganizacaoAtiva } from "../_shared/organizacao-ativa.ts";

/**
 * G9 - envio multicanal (WhatsApp Cloud API + Twilio SMS).
 *
 * Dois modos, mesma function:
 *   1. usuario autenticado (JWT) -> envia na hora o corpo informado;
 *   2. cron (`isCronAuthorized`) -> drena `message_logs` com status 'queued'.
 *
 * A credencial do provedor nunca sai decifrada do banco: `message_channel_secret`
 * (SECURITY DEFINER) so libera para manager+ da organizacao ou service_role, e
 * a function nao devolve o token em nenhuma resposta nem em log.
 *
 * Sem `MESSAGE_SECRET_KEY` no vault a function responde 503 dizendo o que falta —
 * nunca finge envio.
 */

const ALLOWED_ORIGINS = [
  "https://promo-lux-v2.vercel.app",
  "http://localhost:8080",
  "http://localhost:8081",
  "http://localhost:8082",
  "http://localhost:5173",
  "http://127.0.0.1:8080",
  "http://127.0.0.1:8081",
  "http://127.0.0.1:8082",
  "http://127.0.0.1:5173",
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": CABECALHOS_SDK,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

// 30 envios/hora por organizacao: SMS e cobrado por unidade e WhatsApp limita
// conversa iniciada pelo negocio. Contem loop de um unico usuario sem atrapalhar
// uso legitimo.
const ENVIO_RATE_LIMIT_PER_HOUR = 30;
// Linhas processadas por rodada do cron (a cada 5 min).
const CRON_LOTE = 20;
const LIMITE_TEXTO_SMS = 1600;

interface Canal {
  id: string;
  organization_id: string;
  channel: "whatsapp" | "sms";
  name: string;
  account_ref: string;
  from_number: string | null;
  is_active: boolean;
  secret_plain: string | null;
}

interface ResultadoEnvio {
  ok: boolean;
  provider: string;
  provider_message_id?: string | null;
  error?: string;
}

const logEvento = (level: LogLevel, msg: string, detail?: Record<string, unknown>, req?: Request | null) =>
  logEstruturado("message-send", level, msg, detail ?? {}, req);

/** Telefone em E.164: apenas digitos, com `+` opcional na frente. */
function normalizarTelefone(bruto: string): string | null {
  const limpo = bruto.replace(/[\s().-]/g, "");
  if (!/^\+?\d{8,15}$/.test(limpo)) return null;
  return limpo.startsWith("+") ? limpo : `+${limpo}`;
}

async function enviarWhatsApp(canal: Canal, to: string, body: string): Promise<ResultadoEnvio> {
  const token = canal.secret_plain ?? "";
  const url = `https://graph.facebook.com/v21.0/${canal.account_ref}/messages`;
  try {
    const resposta = await fetchComPrazo(
      url,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: to.replace("+", ""),
          type: "text",
          text: { preview_url: false, body },
        }),
      },
      { prazoMs: PRAZOS_MS.envioEmail, rotulo: "graph.messages" },
    );
    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      logEvento("warn", "graph recusou", { status: resposta.status, code: dados?.error?.code ?? null });
      return {
        ok: false,
        provider: "whatsapp",
        error: dados?.error?.message ?? `HTTP ${resposta.status}`,
      };
    }
    return { ok: true, provider: "whatsapp", provider_message_id: dados?.messages?.[0]?.id ?? null };
  } catch (e) {
    return { ok: false, provider: "whatsapp", error: (e as Error).message };
  }
}

async function enviarSms(canal: Canal, to: string, body: string): Promise<ResultadoEnvio> {
  const token = canal.secret_plain ?? "";
  const url = `https://api.twilio.com/2010-04-01/Accounts/${canal.account_ref}/Messages.json`;
  const params = new URLSearchParams({ To: to, From: canal.from_number ?? "", Body: body });
  try {
    const resposta = await fetchComPrazo(
      url,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${btoa(`${canal.account_ref}:${token}`)}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      },
      { prazoMs: PRAZOS_MS.envioEmail, rotulo: "twilio.messages" },
    );
    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      logEvento("warn", "twilio recusou", { status: resposta.status, code: dados?.code ?? null });
      return { ok: false, provider: "sms", error: dados?.message ?? `HTTP ${resposta.status}` };
    }
    return { ok: true, provider: "sms", provider_message_id: dados?.sid ?? null };
  } catch (e) {
    return { ok: false, provider: "sms", error: (e as Error).message };
  }
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method_not_allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json", ...extra },
    });

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    return json({ error: "unauthorized", detail: "Token ausente" }, 401);
  }

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
  const SUPABASE_ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!SUPABASE_URL || !SUPABASE_ANON || !SUPABASE_SERVICE_ROLE) {
    return json({ error: "server_misconfigured" }, 500);
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const client = createClient(SUPABASE_URL, SUPABASE_ANON, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const ehCron = isCronAuthorized(req);

  /**
   * Abre a credencial do canal usando o cliente cujo papel precisa passar na
   * checagem da RPC: service_role no cron, o do usuario no envio manual.
   */
  async function abrirCanal(
    channelId: string,
    orgEsperada: string | null,
  ): Promise<{ canal: Canal } | { erro: string; status: number }> {
    const runner = ehCron ? admin : client;
    const { data, error } = await runner.rpc("message_channel_secret", { _channel_id: channelId });
    if (error) {
      logEvento("error", "falha ao abrir credencial", { code: error.code, message: error.message });
      const status = error.code === "42501" ? 403 : 500;
      return { erro: error.message, status };
    }
    const linha = (Array.isArray(data) ? data[0] : data) as Canal | undefined;
    if (!linha) return { erro: "channel_not_found", status: 404 };
    if (!linha.is_active) return { erro: "channel_inactive", status: 409 };
    if (orgEsperada && linha.organization_id !== orgEsperada) {
      return { erro: "channel_not_in_org", status: 403 };
    }
    return { canal: linha };
  }

  async function despachar(canal: Canal, to: string, texto: string): Promise<ResultadoEnvio> {
    const limite = canal.channel === "sms" ? LIMITE_TEXTO_SMS : LIMITE_TEXTO_WHATSAPP;
    const corpo = texto.slice(0, limite);
    return canal.channel === "whatsapp"
      ? await enviarWhatsApp(canal, to, corpo)
      : await enviarSms(canal, to, corpo);
  }

  async function fecharLog(
    logId: string,
    resultado: ResultadoEnvio,
  ) {
    await admin
      .from("message_logs")
      .update({
        status: resultado.ok ? "sent" : "failed",
        provider: resultado.provider,
        provider_message_id: resultado.provider_message_id ?? null,
        error_message: resultado.error ?? null,
        sent_at: resultado.ok ? new Date().toISOString() : null,
      })
      .eq("id", logId);
  }

  // ── Modo cron: drena a fila 'queued' ────────────────────────────────
  if (ehCron) {
    const { data: fila, error } = await admin
      .from("message_logs")
      .select("id, organization_id, user_id, channel_id, channel, to_number, body, dedupe_key")
      .eq("status", "queued")
      .order("created_at", { ascending: true })
      .limit(CRON_LOTE);
    if (error) respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: error.message, escopo: "message-send",
    });

    let enviados = 0;
    let falhas = 0;
    for (const linha of fila ?? []) {
      if (!linha.channel_id) {
        await admin
          .from("message_logs")
          .update({ status: "failed", error_message: "Canal removido da organizacao" })
          .eq("id", linha.id);
        falhas++;
        continue;
      }
      const aberta = await abrirCanal(linha.channel_id, linha.organization_id);
      if ("erro" in aberta) {
        await admin
          .from("message_logs")
          .update({ status: "failed", error_message: aberta.erro })
          .eq("id", linha.id);
        falhas++;
        continue;
      }
      await admin.from("message_logs").update({ status: "sending" }).eq("id", linha.id);
      const resultado = await despachar(aberta.canal, linha.to_number, linha.body);
      await fecharLog(linha.id, resultado);
      if (resultado.ok) enviados++;
      else falhas++;
    }
    logEvento("info", "cron concluido", { processados: fila?.length ?? 0, enviados, falhas }, req);
    return json({ ok: true, processados: fila?.length ?? 0, enviados, falhas });
  }

  // ── Modo usuario: envio imediato ────────────────────────────────────
  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData?.user) {
    return json({ error: "unauthorized", detail: "Token invalido ou expirado" }, 401);
  }
  const userId = userData.user.id;

  const validado = await validarCorpo(req, CorpoSchema, {
    escopo: "message-send",
    headers: corsHeaders,
  });
  if (!validado.ok) return validado.resposta;
  const corpo = validado.dados;

  // E015: org ativa informada no corpo, vinculo conferido pelo helper; so
  // sem parametro cai na padrao do usuario.
  const orgAtiva = await resolverOrganizacaoAtiva(client, userId, corpo.organization_id);
  if (!orgAtiva.ok) {
    return json({ error: orgAtiva.erro, detail: orgAtiva.mensagem }, orgAtiva.erro === "org_nao_membro" ? 403 : 403);
  }
  const orgId = orgAtiva.organizationId;

  const { data: rl } = await admin.rpc("check_oracle_rate_limit", {
    _organization_id: orgId,
    _action: "message_send",
    _limit: ENVIO_RATE_LIMIT_PER_HOUR,
  });
  if (Array.isArray(rl) && rl[0] && rl[0].allowed === false) {
    return json(
      { error: "rate_limit_exceeded", reset_at: rl[0].reset_at, limit: ENVIO_RATE_LIMIT_PER_HOUR },
      429,
      { "Retry-After": "3600" },
    );
  }

  const aberta = await abrirCanal(corpo.channel_id, orgId);
  if ("erro" in aberta) return json({ error: aberta.erro }, aberta.status);
  const canal = aberta.canal;

  let destinoBruto = corpo.to ?? null;
  if (!destinoBruto) {
    const { data: perfil } = await admin
      .from("profiles")
      .select("phone")
      .eq("id", userId)
      .maybeSingle();
    destinoBruto = (perfil?.phone as string | null) ?? null;
  }
  if (!destinoBruto) {
    return json({ error: "phone_required", detail: "Cadastre o telefone no perfil ou informe o destino." }, 400);
  }
  const para = normalizarTelefone(destinoBruto);
  if (!para) return json({ error: "invalid_phone", detail: "Use DDD + numero (E.164)." }, 400);

  const texto = corpo.body.slice(0, canal.channel === "sms" ? LIMITE_TEXTO_SMS : LIMITE_TEXTO_WHATSAPP);

  const { data: criado, error: erroInsert } = await admin
    .from("message_logs")
    .insert({
      organization_id: orgId,
      user_id: userId,
      channel_id: canal.id,
      channel: canal.channel,
      to_number: para,
      body: texto,
      status: "queued",
      dedupe_key: corpo.dedupe_key ?? null,
    })
    .select("id")
    .single();

  if (erroInsert) {
    if (erroInsert.code === "23505") {
      const { data: existente } = await admin
        .from("message_logs")
        .select("id, status, provider_message_id, sent_at")
        .eq("organization_id", orgId)
        .eq("dedupe_key", corpo.dedupe_key ?? "")
        .maybeSingle();
      return json({ ok: true, deduplicado: true, log: existente }, 200);
    }
    logEvento("error", "falha ao registrar envio", { code: erroInsert.code, message: erroInsert.message }, req);
    return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: erroInsert.message, escopo: "message-send",
    });
  }

  const logId = (criado as { id: string }).id;
  await admin.from("message_logs").update({ status: "sending" }).eq("id", logId);
  const resultado = await despachar(canal, para, texto);
  await fecharLog(logId, resultado);

  if (!resultado.ok) {
    logEvento("warn", "falha no envio", { canal: canal.channel, erro: resultado.error }, req);
    return json({ error: "send_failed", detail: resultado.error, log_id: logId }, 502);
  }

  return json({
    ok: true,
    log_id: logId,
    channel: canal.channel,
    provider_message_id: resultado.provider_message_id ?? null,
  });
});