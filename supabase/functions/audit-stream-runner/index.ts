// ============================================================================
// audit-stream-runner -- entrega continua do audit log para SIEM (H10).
//
// Modos:
//   1. cron (pg_cron + net.http_post, a cada 5 min): percorre TODO stream ativo
//      e entrega a janela pendente de cada um;
//   2. usuario (JWT de admin do stream): "Enviar agora" no painel -- entrega
//      so aquele stream, util para testar o destino sem esperar o ciclo.
//
// Garantias:
//   - o cursor so avanca quando o destino responde 2xx (`audit_stream_commit`
//     com status 'sent'); falha mantem a janela, entao nada se perde;
//   - PII ja sai mascarada do banco (`audit_stream_fetch` usa pii_redact_jsonb);
//   - o destino passa por `assertSafeOutboundUrl` a cada envio, porque o DNS do
//     host pode mudar depois do cadastro (SSRF);
//   - o segredo nunca aparece em resposta nem em log: so vai no cabecalho
//     configurado e na assinatura HMAC `X-Lux-Signature`.
// ============================================================================

import { lerTextoComTeto, TETO_RESPOSTA_BYTES } from "../_shared/leitura-com-teto.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { corsPara } from "../_shared/cors.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoRunner } from "./schema.ts";
import { assertSafeOutboundUrl } from "../_shared/ssrf-guard.ts";
import {
  assinarCorpo,
  ehFormatoStream,
  formatarEventos,
  mimeDoFormato,
  type EventoAuditoria,
  type FormatoStream,
} from "../_shared/audit-stream-format.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logWarn } from "../_shared/log-estruturado.ts";

const LOTE = 500;
const PRAZO_ENVIO_MS = 20_000;
const MAX_STREAMS_POR_CICLO = 50;

type Stream = {
  id: string;
  organization_id: string;
  name: string;
  endpoint_url: string;
  format: string;
  auth_header_name: string;
  auth_hint: string | null;
  filters_actions: string[];
  filters_tables: string[];
};

function json(body: unknown, status = 200, req?: Request): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...(req ? corsPara(req) : {}), "Content-Type": "application/json" },
  });
}

type Resultado = {
  stream_id: string;
  status: "sent" | "failed" | "empty" | "blocked";
  row_count: number;
  http_status?: number;
  error?: string;
};

/**
 * Tipo concreto do client deste modulo. `ReturnType<typeof createClient>`
 * direto pega a ultima overload sem genericos e nao casa com o valor real.
 */
function criarCliente(url: string, key: string) {
  return createClient(url, key);
}
type Db = ReturnType<typeof criarCliente>;

async function entregarStream(
  supabase: Db,
  stream: Stream,
  opts: { dryRun?: boolean } = {},
  req?: Request,
): Promise<Resultado> {
  const { data: linhas, error } = await supabase.rpc("audit_stream_fetch", {
    _stream_id: stream.id,
    _limit: LOTE,
  });
  if (error) {
    return { stream_id: stream.id, status: "failed", row_count: 0, error: `fetch: ${error.message}` };
  }

  const eventos = (linhas ?? []) as EventoAuditoria[];
  if (eventos.length === 0) {
    return { stream_id: stream.id, status: "empty", row_count: 0 };
  }

  const formato: FormatoStream = ehFormatoStream(stream.format) ? stream.format : "ndjson";
  const corpo = formatarEventos(eventos, formato);

  if (opts.dryRun) {
    return { stream_id: stream.id, status: "empty", row_count: eventos.length };
  }

  const primeiro = eventos[0];
  const ultimo = eventos[eventos.length - 1];

  // SSRF: revalidado a cada envio, nao apenas no cadastro.
  const veredito = await assertSafeOutboundUrl(stream.endpoint_url);
  if (!veredito.safe) {
    await supabase.rpc("audit_stream_commit", {
      _stream_id: stream.id,
      _status: "blocked",
      _row_count: eventos.length,
      _http_status: null,
      _error: `URL bloqueada (${veredito.reason ?? "motivo desconhecido"})`,
      _duration_ms: 0,
      _window_from: primeiro.created_at,
      _window_to: ultimo.created_at,
      _last_created_at: null,
      _last_id: null,
    });
    return {
      stream_id: stream.id,
      status: "blocked",
      row_count: eventos.length,
      error: veredito.reason ?? "URL bloqueada",
    };
  }

  const { data: segredo } = await supabase.rpc("audit_stream_secret", { _stream_id: stream.id });

  const headers: Record<string, string> = {
    "Content-Type": mimeDoFormato(formato),
    "User-Agent": "PromoLux-AuditStream/1.0",
    "X-Lux-Stream": stream.id,
  };
  if (stream.auth_hint && segredo) {
    headers[stream.auth_header_name || "Authorization"] = String(segredo);
    headers["X-Lux-Signature"] = await assinarCorpo(String(segredo), corpo);
  }

  const inicio = Date.now();
  let httpStatus: number | null = null;
  let erroEnvio: string | null = null;
  try {
    const res = await fetch(stream.endpoint_url, {
      method: "POST",
      headers,
      body: corpo,
      signal: AbortSignal.timeout(PRAZO_ENVIO_MS),
    });
    httpStatus = res.status;
    if (!res.ok) {
      const texto = (await lerTextoComTeto(res, TETO_RESPOSTA_BYTES)).texto;
      erroEnvio = `HTTP ${res.status}${texto ? `: ${texto.slice(0, 300)}` : ""}`;
    }
  } catch (e) {
    erroEnvio = e instanceof Error ? `${e.name}: ${e.message}` : "falha de rede";
  }
  const duracao = Date.now() - inicio;
  const sucesso = erroEnvio === null && httpStatus !== null && httpStatus >= 200 && httpStatus < 300;
  if (!sucesso) {
    logWarn("audit-stream-runner", "entrega_falhou", {
      stream_id: stream.id, http_status: httpStatus, detalheInterno: erroEnvio,
    }, req);
  }

  await supabase.rpc("audit_stream_commit", {
    _stream_id: stream.id,
    _status: sucesso ? "sent" : "failed",
    _row_count: eventos.length,
    _http_status: httpStatus,
    _error: erroEnvio,
    _duration_ms: duracao,
    _window_from: primeiro.created_at,
    _window_to: ultimo.created_at,
    _last_created_at: sucesso ? ultimo.created_at : null,
    _last_id: sucesso ? ultimo.id : null,
  });

  return {
    stream_id: stream.id,
    status: sucesso ? "sent" : "failed",
    row_count: eventos.length,
    http_status: httpStatus ?? undefined,
    error: erroEnvio ?? undefined,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405, req);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = criarCliente(supabaseUrl, serviceKey);

  const validado = await validarCorpo(req, CorpoRunner, {
    escopo: "audit-stream-runner",
    headers: corsPara(req),
    corpoVazioComoObjeto: true,
  });
  if (!validado.ok) return validado.resposta;
  const streamId = validado.dados.stream_id ?? null;
  const dryRun = validado.dados.dry_run;

  const isCron = isCronAuthorized(req);
  let alvoIds: string[];

  if (isCron) {
    if (streamId) {
      alvoIds = [streamId];
    } else {
      const { data: ativos, error } = await supabase
        .from("audit_log_streams")
        .select("id")
        .eq("is_active", true)
        .order("last_delivered_at", { ascending: true, nullsFirst: true })
        .limit(MAX_STREAMS_POR_CICLO);
      if (error) return respostaDeErro({
        status: 500, codigo: "consulta_falhou",
        mensagem: "Não foi possível concluir a operação.",
        detalheInterno: error, escopo: "audit-stream-runner",
      });
      alvoIds = (ativos ?? []).map((r: { id: string }) => r.id);
    }
  } else {
    // Modo usuario: a RLS de `audit_log_streams` so deixa o admin da organizacao
    // ler a propria linha. Sem linha, a resposta e 403 -- sem revelar se o id
    // existe em outra organizacao.
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "unauthorized" }, 401, req);
    if (!streamId) return json({ error: "stream_id obrigatorio no modo usuario" }, 400, req);

    const userClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: usuario } = await userClient.auth.getUser();
    if (!usuario?.user) return json({ error: "unauthorized" }, 401, req);

    const { data: permitido } = await userClient
      .from("audit_log_streams")
      .select("id")
      .eq("id", streamId)
      .maybeSingle();
    if (!permitido) return json({ error: "forbidden" }, 403, req);
    alvoIds = [streamId];
  }

  if (alvoIds.length === 0) return json({ ok: true, processados: 0, resultados: [] }, 200, req);

  const { data: streams, error: erroStreams } = await supabase
    .from("audit_log_streams")
    .select("id, organization_id, name, endpoint_url, format, auth_header_name, auth_hint, filters_actions, filters_tables")
    .in("id", alvoIds);
  if (erroStreams) return respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: erroStreams, escopo: "audit-stream-runner",
  });

  const resultados: Resultado[] = [];
  for (const stream of (streams ?? []) as Stream[]) {
    resultados.push(await entregarStream(supabase, stream, { dryRun }, req));
  }

  return json(
    {
      ok: resultados.every((r) => r.status !== "failed" && r.status !== "blocked"),
      processados: resultados.length,
      resultados,
    },
    200,
    req,
  );
});